export type TransactionType = 'income' | 'expense' | 'transfer';
export type CategoryType = 'income' | 'expense';
export type AccountType = 'cash' | 'card' | 'deposit' | 'credit' | 'ewallet';
export type Priority = 'low' | 'medium' | 'high';
export type GoalStatus = 'active' | 'completed' | 'paused';
export type PurchaseStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled';
export type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type DebtDirection = 'owed_to_me' | 'i_owe';
export type DebtStatus = 'active' | 'partial' | 'closed';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  currency: string;
  initialBalance: number;
  color: string;
  icon: string;
  creditLimit: number | null;
  includeInTotal: boolean;
  isArchived: boolean;
  createdAt: string;
}

export interface AccountWithBalance extends Account {
  balance: number;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  budgetLimit: number | null;
  isCustom: boolean;
  isArchived: boolean;
  sortOrder: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  date: string;
  comment: string | null;
  recurringId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionListItem extends Transaction {
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  accountName: string;
  toAccountName: string | null;
}

export interface Budget {
  id: string;
  month: string;
  plannedIncome: number;
  createdAt: string;
}

export interface BudgetCategoryRow {
  id: string;
  budgetId: string;
  categoryId: string;
  percent: number | null;
  limitAmount: number;
}

export interface BudgetCategoryProgress {
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  percent: number | null;
  limitAmount: number;
  spent: number;
}

export interface Goal {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string | null;
  priority: Priority;
  status: GoalStatus;
  comment: string | null;
  photoUri: string | null;
  createdAt: string;
}

export interface GoalContribution {
  id: string;
  goalId: string;
  amount: number;
  date: string;
  transactionId: string | null;
}

export interface BigPurchase {
  id: string;
  title: string;
  cost: number;
  savedAmount: number;
  purchaseDate: string | null;
  priority: Priority;
  status: PurchaseStatus;
  comment: string | null;
  createdAt: string;
}

export interface RecurringTransaction {
  id: string;
  templateType: 'income' | 'expense';
  amount: number;
  categoryId: string;
  accountId: string;
  frequency: Frequency;
  nextRunDate: string;
  /** For weekly templates: JS getDay() values (0=Sun..6=Sat). Empty/null = every 7 days. */
  weekdays: number[] | null;
  /** Loan tracking: total debt amount to repay (credit payments). */
  totalDebt: number | null;
  /** Loan tracking: date of the final payment; the template deactivates after it. */
  endDate: string | null;
  comment: string | null;
  isActive: boolean;
}

export interface RecurringListItem extends RecurringTransaction {
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  accountName: string;
}

export interface Debt {
  id: string;
  direction: DebtDirection;
  counterparty: string;
  amount: number;
  remainingAmount: number;
  date: string;
  dueDate: string | null;
  status: DebtStatus;
  comment: string | null;
}

export interface DebtPayment {
  id: string;
  debtId: string;
  amount: number;
  date: string;
}
