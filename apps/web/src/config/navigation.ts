import {
  LayoutDashboard,
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Receipt,
  History,
  Boxes,
  Users,
  Briefcase,
  BookOpen,
  Building2,
  Wallet,
  CalendarCheck,
  BarChart3,
  Sliders,
  CreditCard,
  Lock,
  FileDiff,
  TrendingUp,
  LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  exact?: boolean;
}

export interface NavGroup {
  name: string;
  items: NavItem[];
}

export const NAVIGATION_GROUPS: NavGroup[] = [
  {
    name: 'প্রধান মেনু',
    items: [
      { label: 'ড্যাশবোর্ড', href: '/', icon: LayoutDashboard, exact: true },
      { label: 'RM সংগ্রহ', href: '/rm/collection', icon: ArrowDownLeft },
      { label: 'RM বিক্রি', href: '/rm/sales', icon: ArrowUpRight },
      { label: 'গ্রাহক', href: '/rm/customers', icon: Users },
      { label: 'ক্রেতা', href: '/rm/buyers', icon: Briefcase },
      { label: 'আজকের হিসাব', href: '/rm/today', icon: CalendarCheck, badge: 'আজ' },
      { label: 'RM মজুত', href: '/rm/stock', icon: Boxes },
      { label: 'টাকা-পয়সার হিসাব', href: '/rm/cash', icon: Wallet },
      { label: 'রিপোর্ট', href: '/rm/reports', icon: BarChart3 },
      { label: 'সেটিংস', href: '/settings', icon: Sliders },
    ],
  },
  {
    name: 'অন্যান্য হিসাব ও সেবা',
    items: [
      { label: 'গ্রাহক পরিশোধ', href: '/financials/payments', icon: ArrowDownLeft },
      { label: 'ক্রেতা গ্রহণ', href: '/financials/receipts', icon: ArrowUpRight },
      { label: 'আজকের হিসাব বন্ধ', href: '/controls/daily-closing', icon: Lock },
      { label: 'খরচের হিসাব', href: '/financials/expenses', icon: CreditCard },
      { label: 'লাভ-ক্ষতি বিবরণী', href: '/reports/profit-loss', icon: TrendingUp },
      { label: 'মুদ্রা ক্রয় (FX Buy)', href: '/exchange/buy', icon: Coins },
      { label: 'মুদ্রা বিক্রয় (FX Sell)', href: '/exchange/sell', icon: Coins },
    ],
  },
];
