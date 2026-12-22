import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCsvContent, escapeCsvCell } from '../utils/csv';

describe('mobile CSV export helper', () => {
  it('prefixes formula-injection payloads with a single quote', () => {
    assert.equal(escapeCsvCell('=HYPERLINK("http://evil")'), `"'=HYPERLINK(""http://evil"")"`);
    assert.equal(escapeCsvCell('+1+1'), "'+1+1");
    assert.equal(escapeCsvCell('-cmd'), "'-cmd");
    assert.equal(escapeCsvCell('@SUM(A1)'), "'@SUM(A1)");
  });

  it('escapes commas, quotes, and newlines and preserves UTF-8 BOM for Vietnamese text', () => {
    const csv = buildCsvContent(
      ['Ngày', 'Danh mục', 'Ghi chú', 'Số tiền'],
      [['2026-12-22', 'Ăn uống', 'Cơm, "trà đá"', 45000]],
    );
    assert.ok(csv.startsWith('\uFEFF'));
    assert.ok(csv.includes('Ngày,Danh mục,Ghi chú,Số tiền'));
    assert.ok(csv.includes('2026-12-22,Ăn uống,"Cơm, ""trà đá""",45000'));
  });

  it('handles null and undefined values safely', () => {
    assert.equal(escapeCsvCell(null), '');
    assert.equal(escapeCsvCell(undefined), '');
  });
});
