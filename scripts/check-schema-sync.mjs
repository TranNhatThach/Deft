import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT_SQL_PATH = path.join(ROOT_DIR, 'schema.sql');
const PRISMA_SQL_PATH = path.join(ROOT_DIR, 'backend-deft', 'prisma', 'schema.sql');
const PRISMA_SCHEMA_PATH = path.join(ROOT_DIR, 'backend-deft', 'prisma', 'schema.prisma');

const PRISMA_SCALARS = new Set([
  'String',
  'Int',
  'BigInt',
  'Float',
  'Decimal',
  'Boolean',
  'DateTime',
  'Json',
  'Bytes',
]);

function sha256(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

function stripSqlComments(sql) {
  return sql.replace(/--.*$/gm, '');
}

function parseSqlEnums(sql) {
  const enums = new Set();
  const re = /CREATE\s+TYPE\s+(?:"?public"?\.)?"?([a-zA-Z_][a-zA-Z0-9_]*)"?\s+AS\s+ENUM/gi;
  let match;
  while ((match = re.exec(sql)) !== null) {
    enums.add(match[1]);
  }
  return enums;
}

function parseSqlTables(sql) {
  const cleaned = stripSqlComments(sql);
  const tables = new Map();
  const re = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:"?public"?\.)?"?([a-zA-Z_][a-zA-Z0-9_]*)"?\s*\(/gi;
  let match;
  while ((match = re.exec(cleaned)) !== null) {
    const tableName = match[1];
    let idx = re.lastIndex;
    let depth = 1;
    while (idx < cleaned.length && depth > 0) {
      const ch = cleaned[idx];
      if (ch === '(') depth += 1;
      else if (ch === ')') depth -= 1;
      idx += 1;
    }
    const body = cleaned.slice(re.lastIndex, idx - 1);
    const cols = new Set();
    for (const rawLine of body.split('\n')) {
      const line = rawLine.trim();
      if (!line) continue;
      if (/^(CONSTRAINT|PRIMARY|UNIQUE|FOREIGN|CHECK)\b/i.test(line)) continue;
      const colMatch = /^"?([a-zA-Z_][a-zA-Z0-9_]*)"?\s+[A-Za-z]/.exec(line);
      if (colMatch) {
        cols.add(colMatch[1]);
      }
    }
    tables.set(tableName, cols);
  }
  return tables;
}

function parsePrismaEnums(prismaSource) {
  const enums = new Map(); // prismaName -> sqlName
  const re = /^\s*enum\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{([\s\S]*?)^\s*\}/gm;
  let match;
  while ((match = re.exec(prismaSource)) !== null) {
    const prismaName = match[1];
    const body = match[2];
    const mapMatch = /@@map\("([^"]+)"\)/.exec(body);
    enums.set(prismaName, mapMatch ? mapMatch[1] : prismaName);
  }
  return enums;
}

function parsePrismaModels(prismaSource, prismaEnumNames) {
  const models = new Map(); // tableName -> { modelName, columns: Set<string> }
  const re = /^\s*model\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{([\s\S]*?)^\s*\}/gm;
  let match;
  while ((match = re.exec(prismaSource)) !== null) {
    const modelName = match[1];
    const body = match[2];
    const mapMatch = /@@map\("([^"]+)"\)/.exec(body);
    const tableName = mapMatch ? mapMatch[1] : modelName;
    const columns = new Set();

    for (const rawLine of body.split('\n')) {
      const line = rawLine.replace(/\/\/.*$/, '').trim();
      if (!line || line.startsWith('@@')) continue;
      const fieldMatch = /^([A-Za-z_][A-Za-z0-9_]*)\s+([A-Za-z_][A-Za-z0-9_]*)(\[\]|\?)?/.exec(line);
      if (!fieldMatch) continue;
      const [, fieldName, fieldType, suffix] = fieldMatch;
      if (suffix === '[]') continue; // relation list
      if (!PRISMA_SCALARS.has(fieldType) && !prismaEnumNames.has(fieldType)) continue; // relation field
      const colMapMatch = /@map\("([^"]+)"\)/.exec(line);
      columns.add(colMapMatch ? colMapMatch[1] : fieldName);
    }

    models.set(tableName, { modelName, columns });
  }
  return models;
}

function main() {
  const errors = [];

  if (!fs.existsSync(ROOT_SQL_PATH)) {
    console.error(`Missing root schema file: ${ROOT_SQL_PATH}`);
    process.exit(1);
  }
  if (!fs.existsSync(PRISMA_SCHEMA_PATH)) {
    console.error(`Missing Prisma schema file: ${PRISMA_SCHEMA_PATH}`);
    process.exit(1);
  }

  const rootSql = fs.readFileSync(ROOT_SQL_PATH, 'utf8');
  const prismaSource = fs.readFileSync(PRISMA_SCHEMA_PATH, 'utf8');

  let sqlHashStatus = 'root-only';
  if (fs.existsSync(PRISMA_SQL_PATH)) {
    const prismaSql = fs.readFileSync(PRISMA_SQL_PATH, 'utf8');
    const rootHash = sha256(rootSql);
    const prismaHash = sha256(prismaSql);
    if (rootHash !== prismaHash) {
      errors.push(
        `SHA-256 mismatch between schema.sql (${rootHash.slice(0, 12)}) and backend-deft/prisma/schema.sql (${prismaHash.slice(0, 12)})`,
      );
      sqlHashStatus = 'MISMATCH';
    } else {
      sqlHashStatus = `MATCH (${rootHash.slice(0, 12)})`;
    }
  }

  const sqlEnums = parseSqlEnums(rootSql);
  const prismaEnums = parsePrismaEnums(prismaSource);
  for (const [prismaName, sqlName] of prismaEnums.entries()) {
    if (!sqlEnums.has(sqlName)) {
      errors.push(`Enum "${prismaName}" (mapped to "${sqlName}") exists in schema.prisma but is missing from schema.sql`);
    }
  }
  const prismaSqlEnumNames = new Set(prismaEnums.values());
  for (const sqlEnum of sqlEnums) {
    if (!prismaSqlEnumNames.has(sqlEnum)) {
      errors.push(`Enum "${sqlEnum}" exists in schema.sql but is missing from schema.prisma`);
    }
  }

  const sqlTables = parseSqlTables(rootSql);
  const prismaModels = parsePrismaModels(prismaSource, new Set(prismaEnums.keys()));
  let checkedColumns = 0;

  for (const [tableName, { modelName, columns }] of prismaModels.entries()) {
    const sqlCols = sqlTables.get(tableName);
    if (!sqlCols) {
      errors.push(`Model "${modelName}" (table "${tableName}") exists in schema.prisma but is missing from schema.sql`);
      continue;
    }
    for (const col of columns) {
      checkedColumns += 1;
      if (!sqlCols.has(col)) {
        errors.push(`Column "${tableName}.${col}" exists in schema.prisma (${modelName}) but is missing from schema.sql`);
      }
    }
  }

  for (const sqlTable of sqlTables.keys()) {
    if (!prismaModels.has(sqlTable)) {
      errors.push(`Table "${sqlTable}" exists in schema.sql but is missing from schema.prisma`);
    }
  }

  if (errors.length > 0) {
    console.error('[check-schema-sync] FAILED');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `[check-schema-sync] PASS · hash=${sqlHashStatus} · tables=${prismaModels.size} · enums=${prismaEnums.size} · columns=${checkedColumns}`,
  );
}

main();
