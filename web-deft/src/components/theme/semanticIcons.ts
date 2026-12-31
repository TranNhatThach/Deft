/**
 * Semantic Icon Registry (Part 2.B & Part 6).
 * Maps domain-meaningful semantic keys (navigation.*, action.*, status.*, category.*)
 * to canonical icon keys, allowing any Icon Pack to swap visuals uniformly
 * without depending on positional or label-based lookups.
 */
export const SEMANTIC_ICON_MAP = {
  // Navigation
  'navigation.overview': 'layout-dashboard',
  'navigation.dashboard': 'layout-dashboard',
  'navigation.transactions': 'arrow-right-left',
  'navigation.budgets': 'pie-chart',
  'navigation.analytics': 'bar-chart-3',
  'navigation.goals': 'target',
  'navigation.inbox': 'inbox',
  'navigation.notifications': 'bell',
  'navigation.settings': 'settings',
  'navigation.themes': 'palette',
  'navigation.admin': 'shield-check',

  // Actions
  'action.create': 'plus',
  'action.edit': 'pencil',
  'action.delete': 'trash-2',
  'action.search': 'search',
  'action.filter': 'filter',
  'action.export': 'download',
  'action.import': 'upload',
  'action.refresh': 'refresh-cw',
  'action.preview': 'eye',
  'action.reset': 'rotate-ccw',
  'action.feedback': 'message-square-plus',
  'action.close': 'x',

  // Status
  'status.success': 'check-circle-2',
  'status.warning': 'alert-triangle',
  'status.error': 'alert-circle',
  'status.info': 'info',
  'status.locked': 'lock',

  // Categories
  'category.food': 'utensils',
  'category.coffee': 'coffee',
  'category.transport': 'car',
  'category.shopping': 'shopping-bag',
  'category.housing': 'home',
  'category.bills': 'receipt',
  'category.entertainment': 'gamepad-2',
  'category.health': 'heart',
  'category.work': 'briefcase',
  'category.income': 'wallet',
  'category.investment': 'trending-up',
  'category.gift': 'gift',
  'category.other': 'tag',
} as const;

export type SemanticIconKey = keyof typeof SEMANTIC_ICON_MAP;

/**
 * Resolves a semantic icon key (e.g. "navigation.budgets") to its canonical icon name.
 * Non-semantic raw keys pass through unchanged for full backward compatibility.
 */
export function resolveSemanticIconKey(name?: string | null): string | undefined {
  if (!name) return undefined;
  if (Object.prototype.hasOwnProperty.call(SEMANTIC_ICON_MAP, name)) {
    return SEMANTIC_ICON_MAP[name as SemanticIconKey];
  }
  return name;
}
