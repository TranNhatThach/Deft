import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PLACEHOLDER_PATTERNS = [
  'your_super_secret',
  'replace_with_',
  'change_me',
  'example',
];
const OPTIONAL_INTEGRATIONS = [
  'RESEND_API_KEY',
  'TURNSTILE_SECRET_KEY',
  'ADMIN_EMAILS',
  'GEMINI_API_KEY',
];

function parseEnvFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const map = new Map();
  const invalidLines = [];
  const lines = raw.split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) {
      invalidLines.push(i + 1);
      continue;
    }
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      invalidLines.push(i + 1);
      continue;
    }
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    map.set(key, val);
  }

  return { map, invalidLines };
}

function isPlaceholder(val) {
  const lower = val.toLowerCase();
  return PLACEHOLDER_PATTERNS.some((p) => lower.includes(p));
}

function checkExamples() {
  const candidates = [
    '.env.example',
    '.env.deploy.example',
    path.join('backend-deft', '.env.example'),
  ];
  const errors = [];
  let checked = 0;

  for (const rel of candidates) {
    const full = path.join(ROOT_DIR, rel);
    if (!fs.existsSync(full)) continue;
    checked += 1;

    const { map, invalidLines } = parseEnvFile(full);
    if (invalidLines.length > 0) {
      errors.push(`${rel}: invalid KEY=VALUE syntax on line(s) ${invalidLines.join(', ')}`);
    }
    if (!map.has('JWT_ACCESS_SECRET')) {
      errors.push(`${rel}: missing JWT_ACCESS_SECRET`);
    }
    if (!map.has('JWT_REFRESH_SECRET')) {
      errors.push(`${rel}: missing JWT_REFRESH_SECRET`);
    }
    if (!map.has('DATABASE_URL') && !map.has('POSTGRES_PASSWORD')) {
      errors.push(`${rel}: missing DATABASE_URL or POSTGRES_PASSWORD`);
    }
  }

  if (checked === 0) {
    errors.push('No .env example template files found.');
  }

  if (errors.length > 0) {
    console.error('[check-env --examples] FAILED');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(`[check-env --examples] PASS · templates_checked=${checked}`);
}

function checkActiveEnv(explicitFile) {
  const candidates = explicitFile
    ? [path.resolve(ROOT_DIR, explicitFile)]
    : [path.join(ROOT_DIR, 'backend-deft', '.env'), path.join(ROOT_DIR, '.env')];

  const target = candidates.find((p) => fs.existsSync(p));
  if (!target) {
    console.error('[check-env] No active .env file found.');
    console.error('Copy .env.example to .env (or backend-deft/.env) and fill in real values, then re-run.');
    process.exit(1);
  }

  const rel = path.relative(ROOT_DIR, target);
  const { map, invalidLines } = parseEnvFile(target);
  const errors = [];

  if (invalidLines.length > 0) {
    errors.push(`${rel}: invalid KEY=VALUE syntax on line(s) ${invalidLines.join(', ')}`);
  }

  const dbUrl = map.get('DATABASE_URL') || '';
  const pgPass = map.get('POSTGRES_PASSWORD') || '';
  if (!dbUrl && !pgPass) {
    errors.push(`${rel}: missing DATABASE_URL (or POSTGRES_PASSWORD for Docker compose)`);
  } else if (dbUrl && !/^postgres(ql)?:\/\//i.test(dbUrl)) {
    errors.push(`${rel}: DATABASE_URL must start with postgres:// or postgresql://`);
  }

  const accessSecret = map.get('JWT_ACCESS_SECRET') || '';
  const refreshSecret = map.get('JWT_REFRESH_SECRET') || '';

  if (!accessSecret) {
    errors.push(`${rel}: JWT_ACCESS_SECRET is missing`);
  } else if (accessSecret.length < 32 || isPlaceholder(accessSecret)) {
    errors.push(`${rel}: JWT_ACCESS_SECRET must be >= 32 chars and not a placeholder (length=${accessSecret.length})`);
  }

  if (!refreshSecret) {
    errors.push(`${rel}: JWT_REFRESH_SECRET is missing`);
  } else if (refreshSecret.length < 32 || isPlaceholder(refreshSecret)) {
    errors.push(`${rel}: JWT_REFRESH_SECRET must be >= 32 chars and not a placeholder (length=${refreshSecret.length})`);
  }

  if (accessSecret && refreshSecret && accessSecret === refreshSecret) {
    errors.push(`${rel}: JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be distinct`);
  }

  const integrationStatus = OPTIONAL_INTEGRATIONS.map((key) => {
    const val = (map.get(key) || '').trim();
    return `${key}=${val.length > 0 ? 'configured' : 'unset'}`;
  }).join(' · ');

  if (errors.length > 0) {
    console.error(`[check-env] FAILED (${rel})`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    console.error(`Optional integrations: ${integrationStatus}`);
    process.exit(1);
  }

  console.log(`[check-env] PASS (${rel}) · ${integrationStatus}`);
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--examples')) {
    checkExamples();
    return;
  }

  const fileFlagIdx = args.indexOf('--file');
  const explicitFile = fileFlagIdx !== -1 ? args[fileFlagIdx + 1] : undefined;
  checkActiveEnv(explicitFile);
}

main();
