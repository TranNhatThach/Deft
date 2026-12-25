import React from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  AlignLeft,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpRight,
  BarChart3,
  Bell,
  BellOff,
  BookOpen,
  Briefcase,
  Calendar,
  CalendarRange,
  Car,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Coffee,
  CreditCard,
  Disc3,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Film,
  Filter,
  FolderOpen,
  Gamepad2,
  Gift,
  Headphones,
  Heart,
  Home,
  Inbox,
  Info,
  Image as ImageIcon,
  Landmark,
  Layers,
  LayoutDashboard,
  Leaf,
  List,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquarePlus,
  Moon,
  MoreHorizontal,
  OctagonAlert,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Pencil,
  PieChart,
  Play,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Sun,
  Tag,
  Target,
  Trash2,
  TrendingUp,
  Upload,
  User,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  Wallet,
  Wand2,
  X,
  Zap,
  Copy,
  Code2,
  Flower2,
  type LucideProps,
} from 'lucide-react';

export const ICON_REGISTRY: Record<string, React.ComponentType<LucideProps>> = {
  // Backend & Mobile category keys (kebab-case & camelCase)
  utensils: Utensils,
  car: Car,
  'shopping-bag': ShoppingBag,
  shoppingBag: ShoppingBag,
  'gamepad-2': Gamepad2,
  gamepad2: Gamepad2,
  receipt: Receipt,
  'trending-up': TrendingUp,
  trendingUp: TrendingUp,
  wallet: Wallet,
  coffee: Coffee,
  film: Film,
  'credit-card': CreditCard,
  creditCard: CreditCard,
  'disc-3': Disc3,
  play: Play,
  pause: Pause,
  'skip-back': SkipBack,
  'skip-forward': SkipForward,
  'volume-2': Volume2,
  'volume-x': VolumeX,
  home: Home,
  tag: Tag,
  target: Target,
  heart: Heart,
  briefcase: Briefcase,
  gift: Gift,
  zap: Zap,
  circle: Circle,
  headphones: Headphones,
  landmark: Landmark,
  // Navigation & actions
  'layout-dashboard': LayoutDashboard,
  'arrow-right-left': ArrowRightLeft,
  arrowRightLeft: ArrowRightLeft,
  'arrow-up-right': ArrowUpRight,
  arrowUpRight: ArrowUpRight,
  'arrow-down-left': ArrowDownLeft,
  'arrow-down-right': ArrowDownRight,
  arrowDownRight: ArrowDownRight,
  'arrow-left': ArrowLeft,
  arrowLeft: ArrowLeft,
  'arrow-right': ArrowRight,
  arrowRight: ArrowRight,
  'bar-chart-3': BarChart3,
  'pie-chart': PieChart,
  activity: Activity,
  bell: Bell,
  'bell-off': BellOff,
  clock: Clock,
  inbox: Inbox,
  layers: Layers,
  'loader-2': Loader2,
  'more-horizontal': MoreHorizontal,
  settings: Settings,
  'shield-check': ShieldCheck,
  snowflake: Snowflake,
  sparkles: Sparkles,
  palette: Palette,
  image: ImageIcon,
  leaf: Leaf,
  'flower-2': Flower2,
  'wand-2': Wand2,
  copy: Copy,
  'code-2': Code2,
  calendar: Calendar,
  'calendar-range': CalendarRange,
  'book-open': BookOpen,
  'file-text': FileText,
  'alert-triangle': AlertTriangle,
  alertTriangle: AlertTriangle,
  'alert-circle': AlertCircle,
  'octagon-alert': OctagonAlert,
  'check-circle-2': CheckCircle2,
  'check-check': CheckCheck,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  chevronRight: ChevronRight,
  'align-left': AlignLeft,
  alignLeft: AlignLeft,
  download: Download,
  upload: Upload,
  'external-link': ExternalLink,
  eye: Eye,
  'eye-off': EyeOff,
  eyeOff: EyeOff,
  filter: Filter,
  'sliders-horizontal': SlidersHorizontal,
  'folder-open': FolderOpen,
  folderOpen: FolderOpen,
  info: Info,
  list: List,
  lock: Lock,
  'log-out': LogOut,
  logOut: LogOut,
  mail: Mail,
  menu: Menu,
  'message-square-plus': MessageSquarePlus,
  moon: Moon,
  sun: Sun,
  'panel-left-close': PanelLeftClose,
  'panel-left-open': PanelLeftOpen,
  pencil: Pencil,
  plus: Plus,
  'refresh-cw': RefreshCw,
  'rotate-ccw': RotateCcw,
  rotateCcw: RotateCcw,
  search: Search,
  shield: Shield,
  'trash-2': Trash2,
  trash2: Trash2,
  user: User,
  users: Users,
  x: X,
};

export const CATEGORY_ICON_CHOICES = [
  { key: 'utensils', label: 'Ăn uống' },
  { key: 'coffee', label: 'Cà phê' },
  { key: 'car', label: 'Di chuyển' },
  { key: 'shopping-bag', label: 'Mua sắm' },
  { key: 'home', label: 'Nhà ở' },
  { key: 'receipt', label: 'Hóa đơn' },
  { key: 'gamepad-2', label: 'Giải trí' },
  { key: 'film', label: 'Phim ảnh' },
  { key: 'heart', label: 'Sức khỏe' },
  { key: 'briefcase', label: 'Công việc' },
  { key: 'trending-up', label: 'Đầu tư / Thu' },
  { key: 'wallet', label: 'Ví / Lương' },
  { key: 'credit-card', label: 'Thẻ' },
  { key: 'gift', label: 'Quà tặng' },
  { key: 'zap', label: 'Tiện ích' },
  { key: 'target', label: 'Mục tiêu' },
  { key: 'landmark', label: 'Ngân hàng' },
  { key: 'headphones', label: 'Dịch vụ' },
  { key: 'tag', label: 'Khác' },
  { key: 'circle', label: 'Mặc định' },
] as const;

export function hasIconKey(name?: string | null): boolean {
  if (!name) return false;
  return Object.prototype.hasOwnProperty.call(ICON_REGISTRY, name);
}

import { useOptionalTheme } from '@/contexts/ThemeContext';
import { CUTE_ICON_KEYS, CuteSvgIcon } from './theme/CuteIcons';
import { resolveSemanticIconKey } from './theme/semanticIcons';

interface IconProps {
  name?: string | null;
  size?: number;
  strokeWidth?: number;
  className?: string;
  /** Force Lucide even when cute-svg/duotone-soft pack is active (e.g. inside solid brand buttons or Admin Clean Mode) */
  forceLucide?: boolean;
}

export const Icon: React.FC<IconProps> = ({
  name,
  size = 16,
  strokeWidth = 1.75,
  className,
  forceLucide = false,
}) => {
  const themeCtx = useOptionalTheme();
  const resolvedName = resolveSemanticIconKey(name);
  const activeIconPack = themeCtx?.adminCleanMode
    ? 'lucide'
    : (themeCtx?.effectivePack?.skin.iconPack ?? 'lucide');

  const useCute =
    !forceLucide &&
    activeIconPack === 'cute-svg' &&
    themeCtx?.decorationsEnabled !== false &&
    Boolean(resolvedName && CUTE_ICON_KEYS.has(resolvedName));

  if (useCute) {
    return <CuteSvgIcon name={resolvedName} size={size + 2} className={className} />;
  }

  const Component = (resolvedName && ICON_REGISTRY[resolvedName]) || Tag;
  const isDuotone = !forceLucide && activeIconPack === 'duotone-soft';

  return (
    <Component
      size={size}
      strokeWidth={isDuotone ? Math.max(strokeWidth, 2) : strokeWidth}
      fill={isDuotone ? 'currentColor' : 'none'}
      fillOpacity={isDuotone ? 0.14 : undefined}
      className={className}
      aria-hidden="true"
    />
  );
};
