import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_THEME_MODE,
  DEFAULT_THEME_PACK_ID,
  SHARED_THEME_PACKS,
  resolveSharedThemePackId,
} from '../../../shared/themes';

describe('shared theme sync contract', () => {
  it('exposes valid default mode and pack ID present in SHARED_THEME_PACKS', () => {
    assert.equal(DEFAULT_THEME_MODE, 'light');
    assert.equal(DEFAULT_THEME_PACK_ID, 'soft-blue');
    assert.ok(SHARED_THEME_PACKS.some((p) => p.id === DEFAULT_THEME_PACK_ID));
  });

  it('keeps unique theme IDs and valid palette hex tokens', () => {
    const ids = SHARED_THEME_PACKS.map((p) => p.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const pack of SHARED_THEME_PACKS) {
      assert.match(pack.light.brandPrimary, /^#[0-9a-fA-F]{6}$/);
      assert.match(pack.dark.brandPrimary, /^#[0-9a-fA-F]{6}$/);
      assert.equal(pack.previewSwatches.length, 3);
    }
  });

  it('resolves built-in IDs and safely ignores auto/custom/empty remote values', () => {
    assert.equal(resolveSharedThemePackId('winter-frost'), 'winter-frost');
    assert.equal(resolveSharedThemePackId('cute-pastel'), 'cute-pastel');
    assert.equal(resolveSharedThemePackId('auto'), null);
    assert.equal(resolveSharedThemePackId('ai-custom-999'), null);
    assert.equal(resolveSharedThemePackId(''), null);
    assert.equal(resolveSharedThemePackId(null), null);
    assert.equal(resolveSharedThemePackId(undefined), null);
  });
});
