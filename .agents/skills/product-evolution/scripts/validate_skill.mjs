#!/usr/bin/env node
/**
 * Zero-dependency validator for the `product-evolution` Agent Skill.
 *
 * Usage:
 *   node scripts/validate_skill.mjs
 *   node scripts/validate_skill.mjs --memory <path/to/.product-evolution>
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_ROOT = path.resolve(__dirname, '..');

const REQUIRED_MEMORY_FILES = [
  'PROJECT.md',
  'PRODUCT_GOALS.md',
  'FEATURES.md',
  'ARCHITECTURE.md',
  'USER_JOURNEYS.md',
  'CURRENT_STATE.md',
  'CONSTRAINTS.md',
  'EVOLUTION_BACKLOG.md',
  'DECISIONS.md',
  'EXPERIMENTS.md',
  'LESSONS_LEARNED.md',
];

const REQUIRED_REFERENCES = [
  'layer-0-understanding.md',
  'layer-1-strategy.md',
  'layer-2-discovery.md',
  'layer-3-ideation.md',
  'layer-4-prioritization.md',
  'layer-5-execution.md',
  'layer-6-evaluation.md',
  'layer-7-learning.md',
  'memory-protocol.md',
  'autonomy-and-safety.md',
  'output-formats.md',
];

const errors = [];
const warnings = [];
const stats = {
  markdownFilesChecked: 0,
  linksChecked: 0,
  templatesVerified: 0,
  referencesVerified: 0,
  memoryFilesChecked: 0,
};

function fail(msg) {
  errors.push(msg);
}

function warn(msg) {
  warnings.push(msg);
}

function collectMarkdownFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push(full);
    }
  }
  return results;
}

function stripCodeBlocks(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, '');
}

function validateSkillFrontmatter() {
  const skillFile = path.join(SKILL_ROOT, 'SKILL.md');
  if (!fs.existsSync(skillFile)) {
    fail('Missing required SKILL.md at skill root.');
    return;
  }

  const content = fs.readFileSync(skillFile, 'utf8');
  const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) {
    fail('SKILL.md is missing valid YAML frontmatter delimited by ---.');
    return;
  }

  const fm = fmMatch[1];
  const nameMatch = fm.match(/^name:\s*([a-z0-9-]+)\s*$/m);
  if (!nameMatch) {
    fail('SKILL.md frontmatter must include a lowercase hyphenated `name` field.');
  } else if (nameMatch[1] !== 'product-evolution') {
    fail(`SKILL.md frontmatter name must be "product-evolution", got "${nameMatch[1]}".`);
  }

  if (!/^description:\s*\S+/m.test(fm)) {
    fail('SKILL.md frontmatter must include a non-empty `description` field.');
  }

  const lineCount = content.split(/\r?\n/).length;
  if (lineCount > 220) {
    warn(`SKILL.md is ${lineCount} lines; consider keeping the main entrypoint concise (<= 220 lines) for progressive loading.`);
  }
}

function validateStructure() {
  for (const ref of REQUIRED_REFERENCES) {
    const full = path.join(SKILL_ROOT, 'references', ref);
    if (!fs.existsSync(full)) {
      fail(`Missing required reference file: references/${ref}`);
    } else {
      stats.referencesVerified += 1;
    }
  }

  for (const tpl of REQUIRED_MEMORY_FILES) {
    const full = path.join(SKILL_ROOT, 'resources', 'templates', tpl);
    if (!fs.existsSync(full)) {
      fail(`Missing required memory template: resources/templates/${tpl}`);
    } else {
      stats.templatesVerified += 1;
    }
  }

  const exampleFile = path.join(SKILL_ROOT, 'examples', 'walkthrough-unfamiliar-repo.md');
  if (!fs.existsSync(exampleFile)) {
    fail('Missing worked example: examples/walkthrough-unfamiliar-repo.md');
  }
}

function validateLinksAndPortability() {
  const mdFiles = collectMarkdownFiles(SKILL_ROOT);
  const linkRegex = /\[[^\]]*\]\(([^)]+)\)/g;
  const absolutePathLeakRegex = /(?:[A-Za-z]:\\|\/Users\/|\/home\/)/;

  for (const filePath of mdFiles) {
    stats.markdownFilesChecked += 1;
    const relFile = path.relative(SKILL_ROOT, filePath);
    const raw = fs.readFileSync(filePath, 'utf8');
    const clean = stripCodeBlocks(raw);

    if (absolutePathLeakRegex.test(raw)) {
      fail(`Portability check failed: absolute machine path detected in ${relFile}`);
    }

    let match;
    while ((match = linkRegex.exec(clean)) !== null) {
      const targetRaw = match[1].trim().split('#')[0];
      if (
        !targetRaw ||
        targetRaw.startsWith('http://') ||
        targetRaw.startsWith('https://') ||
        targetRaw.startsWith('mailto:')
      ) {
        continue;
      }

      stats.linksChecked += 1;
      const resolved = path.resolve(path.dirname(filePath), targetRaw);
      if (!fs.existsSync(resolved)) {
        fail(`Broken relative link in ${relFile}: "${match[1]}" -> resolved "${resolved}" does not exist.`);
      }
    }
  }
}

function validateMemoryDirectory(memoryDir) {
  const resolvedDir = path.resolve(memoryDir);
  if (!fs.existsSync(resolvedDir) || !fs.statSync(resolvedDir).isDirectory()) {
    fail(`Memory directory does not exist or is not a directory: ${resolvedDir}`);
    return;
  }

  const allowedSet = new Set(REQUIRED_MEMORY_FILES);
  const placeholderRegex = /(?:<short-sha>|YYYY-MM-DD|<Capability>|<Feature Name>|<Concise Decision Title>)/;
  const epistemicRegex = /\[(FACT|CONFIRMED|HYPOTHESIS|UNKNOWN)(?::[^\]]+)?\]/;

  const entries = fs.readdirSync(resolvedDir).filter((f) => f.endsWith('.md'));
  if (entries.length === 0) {
    warn(`Memory directory ${resolvedDir} contains no Markdown files yet.`);
    return;
  }

  for (const fileName of entries) {
    stats.memoryFilesChecked += 1;
    if (!allowedSet.has(fileName)) {
      warn(`Non-standard memory file in ${resolvedDir}: ${fileName}`);
    }

    const fullPath = path.join(resolvedDir, fileName);
    const content = fs.readFileSync(fullPath, 'utf8');

    if (!content.includes('<!-- product-evolution-memory -->')) {
      fail(`${fileName}: missing <!-- product-evolution-memory --> header marker.`);
    }
    for (const field of ['Last Updated:', 'Commit / Ref:', 'Status:', 'Confidence:', 'Confirmed By:']) {
      if (!content.includes(field)) {
        fail(`${fileName}: missing required metadata field "${field}".`);
      }
    }
    if (placeholderRegex.test(content)) {
      fail(`${fileName}: contains unreplaced template placeholder(s); do not fabricate incomplete memory files.`);
    }
    if (!epistemicRegex.test(content)) {
      warn(`${fileName}: no epistemic tags ([FACT], [CONFIRMED], [HYPOTHESIS], [UNKNOWN]) detected.`);
    }
  }
}

// Parse CLI args
const args = process.argv.slice(2);
let memoryArg = null;
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--memory' && args[i + 1]) {
    memoryArg = args[i + 1];
    i += 1;
  }
}

validateSkillFrontmatter();
validateStructure();
validateLinksAndPortability();
if (memoryArg) {
  validateMemoryDirectory(memoryArg);
}

console.log('=== Product Evolution Skill Validation ===');
console.log(`Skill root:             ${SKILL_ROOT}`);
console.log(`Markdown files checked: ${stats.markdownFilesChecked}`);
console.log(`References verified:    ${stats.referencesVerified}/${REQUIRED_REFERENCES.length}`);
console.log(`Templates verified:     ${stats.templatesVerified}/${REQUIRED_MEMORY_FILES.length}`);
console.log(`Relative links checked: ${stats.linksChecked}`);
if (memoryArg) {
  console.log(`Memory files checked:   ${stats.memoryFilesChecked} (${path.resolve(memoryArg)})`);
}

if (warnings.length > 0) {
  console.log('\nWarnings:');
  for (const w of warnings) console.log(`  [WARN] ${w}`);
}

if (errors.length > 0) {
  console.error('\nValidation FAILED:');
  for (const e of errors) console.error(`  [ERROR] ${e}`);
  process.exit(1);
}

console.log('\nValidation PASSED (0 errors).');
process.exit(0);
