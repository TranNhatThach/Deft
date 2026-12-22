import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  BACKEND_DEFAULT_CATEGORY_ICONS,
  CATEGORY_ICON_OPTIONS,
  resolveCanonicalIconKey,
} from '../components/iconRegistry';

function collectTsxFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsxFiles(full));
    } else if (entry.name.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

describe('iconRegistry backend & UI icon coverage', () => {
  it('maps every backend default category key to a registered icon', () => {
    for (const key of BACKEND_DEFAULT_CATEGORY_ICONS) {
      assert.ok(
        resolveCanonicalIconKey(key) !== null,
        `Backend default icon "${key}" is missing from iconRegistry`,
      );
    }
  });

  it('supports every required kebab-case & camelCase alias', () => {
    const required = [
      'gamepad-2',
      'receipt',
      'trending-up',
      'utensils',
      'car',
      'shopping-bag',
      'wallet',
      'coffee',
      'film',
      'credit-card',
      'home',
      'tag',
      'target',
      'heart',
      'briefcase',
      'gift',
      'zap',
      'circle',
      'piggy-bank',
      'pie-chart',
      'bar-chart-3',
      'calendar',
      'check-circle-2',
      'alert-circle',
      'octagon-alert',
      'download',
      'sun',
      'moon',
      'trash-2',
      'shield-check',
      'file-text',
      // camelCase aliases
      'shoppingBag',
      'creditCard',
      'trash2',
      'shieldCheck',
      'trendingUp',
      'arrowRightLeft',
      'chevronRight',
      'logOut',
    ];
    for (const key of required) {
      assert.ok(
        resolveCanonicalIconKey(key) !== null,
        `Required icon key "${key}" is missing from iconRegistry`,
      );
    }
  });

  it('ensures every static <Icon name="..." /> literal in mobile-deft is registered', () => {
    const mobileRoot = process.cwd();
    const files = [
      path.join(mobileRoot, 'App.tsx'),
      ...collectTsxFiles(path.join(mobileRoot, 'src')),
    ].filter((f) => fs.existsSync(f));

    assert.ok(files.length > 0, 'Expected mobile-deft TSX source files to scan');
    const iconNameRe = /<Icon\b[^>]*\bname="([^"]+)"/g;
    const missing: string[] = [];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      for (const match of content.matchAll(iconNameRe)) {
        const key = match[1];
        if (resolveCanonicalIconKey(key) === null) {
          missing.push(`${path.relative(mobileRoot, file)}: "${key}"`);
        }
      }
    }

    assert.deepEqual(missing, [], `Unregistered static Icon names found: ${missing.join(', ')}`);
  });

  it('returns null for unknown keys and ensures picker options are valid', () => {
    assert.equal(resolveCanonicalIconKey('does-not-exist'), null);
    assert.equal(resolveCanonicalIconKey(undefined), null);
    for (const opt of CATEGORY_ICON_OPTIONS) {
      assert.equal(resolveCanonicalIconKey(opt.key), opt.key);
    }
  });
});
