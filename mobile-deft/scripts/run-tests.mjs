/**
 * Standalone unit test runner for mobile-deft.
 * Compiles pure TypeScript modules and *.test.ts files into a temp dir with the
 * workspace TypeScript compiler, then executes Node 22 built-in `node:test`.
 * Zero extra dependencies, zero build artifacts left in the repo.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'deft-mobile-tests-'));

const entryFiles = [
  path.resolve(projectRoot, '../shared/types.ts'),
  path.resolve(projectRoot, '../shared/themes.ts'),
  path.resolve(projectRoot, 'src/constants/theme.ts'),
  path.resolve(projectRoot, 'src/utils/csv.ts'),
  path.resolve(projectRoot, 'src/api/mappers.ts'),
  path.resolve(projectRoot, 'src/components/iconRegistry.ts'),
  path.resolve(projectRoot, 'src/__tests__/theme.test.ts'),
  path.resolve(projectRoot, 'src/__tests__/csv.test.ts'),
  path.resolve(projectRoot, 'src/__tests__/themeParity.test.ts'),
  path.resolve(projectRoot, 'src/__tests__/mappers.test.ts'),
  path.resolve(projectRoot, 'src/__tests__/iconRegistry.test.ts'),
];

try {
  const program = ts.createProgram(entryFiles, {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
    moduleResolution: ts.ModuleResolutionKind.Node10,
    esModuleInterop: true,
    strict: true,
    skipLibCheck: true,
    outDir,
    rootDir: path.resolve(projectRoot, '..'),
  });

  const emitResult = program.emit();
  const diagnostics = ts
    .getPreEmitDiagnostics(program)
    .concat(emitResult.diagnostics);

  if (diagnostics.length > 0) {
    for (const d of diagnostics) {
      const msg = ts.flattenDiagnosticMessageText(d.messageText, '\n');
      const where =
        d.file && d.start !== undefined
          ? `${d.file.fileName}:${d.file.getLineAndCharacterOfPosition(d.start).line + 1}`
          : 'unknown';
      console.error(`${where}: ${msg}`);
    }
    process.exitCode = 1;
  } else {
    const testFiles = [
      path.join(outDir, 'mobile-deft/src/__tests__/theme.test.js'),
      path.join(outDir, 'mobile-deft/src/__tests__/csv.test.js'),
      path.join(outDir, 'mobile-deft/src/__tests__/themeParity.test.js'),
      path.join(outDir, 'mobile-deft/src/__tests__/mappers.test.js'),
      path.join(outDir, 'mobile-deft/src/__tests__/iconRegistry.test.js'),
    ];
    execFileSync(process.execPath, ['--test', ...testFiles], {
      stdio: 'inherit',
    });
  }
} finally {
  fs.rmSync(outDir, { recursive: true, force: true });
}
