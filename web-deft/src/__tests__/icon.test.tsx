import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CATEGORY_ICON_CHOICES, hasIconKey, Icon } from '@/components/Icon';

const REQUIRED_KEYS = [
  'utensils',
  'car',
  'shopping-bag',
  'gamepad-2',
  'receipt',
  'trending-up',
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
  'shoppingBag',
  'trendingUp',
  'creditCard',
  'arrowRightLeft',
];

const EMOJI_PATTERN = /\p{Extended_Pictographic}/u;

describe('Icon Lucide registry', () => {
  it('maps every required backend and mobile category icon key explicitly', () => {
    for (const key of REQUIRED_KEYS) {
      expect(hasIconKey(key), `Missing icon registry entry for "${key}"`).toBe(true);
      const { container } = render(<Icon name={key} />);
      expect(container.querySelector('svg')).not.toBeNull();
    }
  });

  it('falls back gracefully to Tag SVG for unknown keys', () => {
    expect(hasIconKey('unknown-icon-xyz')).toBe(false);
    const { container } = render(<Icon name="unknown-icon-xyz" />);
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('contains zero Unicode emojis in icon picker choices', () => {
    for (const choice of CATEGORY_ICON_CHOICES) {
      expect(EMOJI_PATTERN.test(choice.key)).toBe(false);
      expect(EMOJI_PATTERN.test(choice.label)).toBe(false);
      expect(hasIconKey(choice.key)).toBe(true);
    }
  });
});
