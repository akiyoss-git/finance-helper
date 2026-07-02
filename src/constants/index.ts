import type { AccountType, CategoryType, Frequency, Priority } from '@/types';

export interface DefaultCategory {
  name: string;
  nameEn: string;
  type: CategoryType;
  icon: string;
  color: string;
  budgetPercent?: number;
}

/** Seeded on first launch. Names are user-editable afterwards. */
export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  // Expenses
  { name: 'Еда', nameEn: 'Food', type: 'expense', icon: 'Utensils', color: '#F59E0B', budgetPercent: 15 },
  { name: 'Транспорт', nameEn: 'Transport', type: 'expense', icon: 'Car', color: '#3B82F6', budgetPercent: 10 },
  { name: 'Жильё', nameEn: 'Housing', type: 'expense', icon: 'House', color: '#8B5CF6', budgetPercent: 30 },
  { name: 'Аптеки/Здоровье', nameEn: 'Health', type: 'expense', icon: 'HeartPulse', color: '#F43F5E' },
  { name: 'Подписки', nameEn: 'Subscriptions', type: 'expense', icon: 'Smartphone', color: '#818CF8' },
  { name: 'Моб. телефон', nameEn: 'Mobile phone', type: 'expense', icon: 'Phone', color: '#0EA5E9' },
  { name: 'Покупки', nameEn: 'Shopping', type: 'expense', icon: 'ShoppingCart', color: '#EC4899' },
  { name: 'Развлечения', nameEn: 'Entertainment', type: 'expense', icon: 'Gamepad2', color: '#22C55E', budgetPercent: 15 },
  { name: 'Подарки', nameEn: 'Gifts', type: 'expense', icon: 'Gift', color: '#F97316' },
  { name: 'Дети', nameEn: 'Kids', type: 'expense', icon: 'Baby', color: '#FACC15' },
  { name: 'Животные', nameEn: 'Pets', type: 'expense', icon: 'Dog', color: '#A3E635' },
  { name: 'Образование', nameEn: 'Education', type: 'expense', icon: 'BookOpen', color: '#06B6D4' },
  { name: 'Отдых', nameEn: 'Vacation', type: 'expense', icon: 'TreePalm', color: '#14B8A6' },
  { name: 'Кредиты (платежи)', nameEn: 'Loan payments', type: 'expense', icon: 'CreditCard', color: '#6366F1' },
  { name: 'Накопления на цели', nameEn: 'Goal savings', type: 'expense', icon: 'PiggyBank', color: '#4ADE80', budgetPercent: 10 },
  { name: 'Другое', nameEn: 'Other', type: 'expense', icon: 'Ellipsis', color: '#6B7280' },
  // Income
  { name: 'Зарплата', nameEn: 'Salary', type: 'income', icon: 'Banknote', color: '#22C55E' },
  { name: 'Подработка', nameEn: 'Side job', type: 'income', icon: 'Briefcase', color: '#3B82F6' },
  { name: 'Продажа', nameEn: 'Sale', type: 'income', icon: 'Tag', color: '#F59E0B' },
  { name: 'Проценты', nameEn: 'Interest', type: 'income', icon: 'Percent', color: '#8B5CF6' },
  { name: 'Подарок', nameEn: 'Gift', type: 'income', icon: 'Gift', color: '#EC4899' },
  { name: 'Возврат', nameEn: 'Refund', type: 'income', icon: 'Undo2', color: '#14B8A6' },
  { name: 'Другое', nameEn: 'Other', type: 'income', icon: 'Ellipsis', color: '#6B7280' },
];

/** Category used for goal contributions (matched by this name). */
export const SAVINGS_CATEGORY_NAME = 'Накопления на цели';

/** Loan-payments category: its recurring templates are shown on the dashboard. */
export const CREDIT_CATEGORY_NAME = 'Кредиты (платежи)';

export const ACCOUNT_TYPE_ICONS: Record<AccountType, string> = {
  cash: 'Banknote',
  card: 'CreditCard',
  deposit: 'Landmark',
  credit: 'WalletCards',
  ewallet: 'Wallet',
};

export const ACCOUNT_TYPE_COLORS: Record<AccountType, string> = {
  cash: '#22C55E',
  card: '#3B82F6',
  deposit: '#8B5CF6',
  credit: '#F59E0B',
  ewallet: '#EC4899',
};

export interface CurrencyDef {
  code: string;
  symbol: string;
  nameRu: string;
  nameEn: string;
}

export const CURRENCIES: CurrencyDef[] = [
  { code: 'RUB', symbol: '₽', nameRu: 'Рубль', nameEn: 'Ruble' },
  { code: 'USD', symbol: '$', nameRu: 'Доллар', nameEn: 'Dollar' },
  { code: 'EUR', symbol: '€', nameRu: 'Евро', nameEn: 'Euro' },
  { code: 'KZT', symbol: '₸', nameRu: 'Тенге', nameEn: 'Tenge' },
  { code: 'BYN', symbol: 'Br', nameRu: 'Бел. рубль', nameEn: 'Bel. ruble' },
  { code: 'UAH', symbol: '₴', nameRu: 'Гривна', nameEn: 'Hryvnia' },
];

export function currencySymbol(code: string): string {
  return CURRENCIES.find((c) => c.code === code)?.symbol ?? code;
}

export const PRIORITIES: Priority[] = ['low', 'medium', 'high'];
export const FREQUENCIES: Frequency[] = ['daily', 'weekly', 'monthly', 'yearly'];

/** Icons offered in the category icon picker. */
export const CATEGORY_ICON_CHOICES: string[] = [
  'Utensils', 'Car', 'House', 'HeartPulse', 'Smartphone', 'Phone', 'ShoppingCart', 'Gamepad2', 'Gift',
  'Baby', 'Dog', 'BookOpen', 'TreePalm', 'CreditCard', 'PiggyBank', 'Banknote', 'Briefcase',
  'Tag', 'Percent', 'Undo2', 'Wallet', 'Landmark', 'Plane', 'GraduationCap', 'Coins',
  'Armchair', 'Users', 'TrendingUp', 'Sparkles', 'ShieldCheck', 'Ellipsis',
];
