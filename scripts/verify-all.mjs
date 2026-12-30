import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mode = (process.argv[2] || 'verify').toLowerCase();

const STEP_GROUPS = {
  checks: [
    { name: 'schema-sync', cwd: ROOT_DIR, cmd: 'node', args: ['scripts/check-schema-sync.mjs'] },
    { name: 'env-examples', cwd: ROOT_DIR, cmd: 'node', args: ['scripts/check-env.mjs', '--examples'] },
  ],
  lint: [
    { name: 'backend:lint', cwd: path.join(ROOT_DIR, 'backend-deft'), cmd: 'npm', args: ['run', 'lint'] },
    { name: 'web:lint', cwd: path.join(ROOT_DIR, 'web-deft'), cmd: 'npm', args: ['run', 'lint'] },
    { name: 'mobile:lint', cwd: path.join(ROOT_DIR, 'mobile-deft'), cmd: 'npm', args: ['run', 'lint'] },
  ],
  test: [
    { name: 'backend:test', cwd: path.join(ROOT_DIR, 'backend-deft'), cmd: 'npm', args: ['test', '--', '--no-cache'] },
    { name: 'web:test', cwd: path.join(ROOT_DIR, 'web-deft'), cmd: 'npm', args: ['test'] },
    { name: 'mobile:test', cwd: path.join(ROOT_DIR, 'mobile-deft'), cmd: 'npm', args: ['test'] },
  ],
  build: [
    { name: 'backend:build', cwd: path.join(ROOT_DIR, 'backend-deft'), cmd: 'npm', args: ['run', 'build'] },
    { name: 'web:build', cwd: path.join(ROOT_DIR, 'web-deft'), cmd: 'npm', args: ['run', 'build'] },
  ],
};

function selectSteps(selectedMode) {
  if (selectedMode === 'lint') return STEP_GROUPS.lint;
  if (selectedMode === 'test') return STEP_GROUPS.test;
  if (selectedMode === 'build') return STEP_GROUPS.build;
  if (selectedMode === 'verify') {
    return [
      ...STEP_GROUPS.checks,
      ...STEP_GROUPS.lint,
      ...STEP_GROUPS.test,
      ...STEP_GROUPS.build,
    ];
  }
  console.error(`Unknown mode "${selectedMode}". Use one of: lint, test, build, verify`);
  process.exit(1);
}

function main() {
  const steps = selectSteps(mode);
  const results = [];
  let hasFailure = false;

  console.log(`\n[verify-all] Running mode="${mode}" (${steps.length} steps)\n`);

  for (const step of steps) {
    console.log(`==> ${step.name}`);
    const started = Date.now();
    const res = spawnSync(step.cmd, step.args, {
      cwd: step.cwd,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    const elapsedSec = ((Date.now() - started) / 1000).toFixed(1);
    const ok = res.status === 0;
    if (!ok) hasFailure = true;
    results.push({ name: step.name, ok, code: res.status ?? 1, elapsedSec });
    console.log(`${ok ? 'PASS' : 'FAIL'} ${step.name} (${elapsedSec}s)\n`);
  }

  console.log('--- Summary ---');
  for (const r of results) {
    const label = r.ok ? 'PASS' : `FAIL (exit ${r.code})`;
    console.log(`  ${r.name.padEnd(16)} ${label.padEnd(16)} ${r.elapsedSec}s`);
  }

  if (hasFailure) {
    process.exit(1);
  }
}

main();
