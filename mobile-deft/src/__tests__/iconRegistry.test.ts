import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BACKEND_DEFAULT_CATEGORY_ICONS,
  CATEGORY_ICON_OPTIONS,
  resolveCanonicalIconKey,
} from '../components/iconRegistry';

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

  it('returns null for unknown keys and ensures picker options are valid', () => {
    assert.equal(resolveCanonicalIconKey('does-not-exist'), null);
    assert.equal(resolveCanonicalIconKey(undefined), null);
    for (const opt of CATEGORY_ICON_OPTIONS) {
      assert.equal(resolveCanonicalIconKey(opt.key), opt.key);
    }
  });
});
