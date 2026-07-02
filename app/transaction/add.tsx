import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { TransactionForm } from '@/features/transactions/TransactionForm';

export default function AddTransactionScreen() {
  const params = useLocalSearchParams<{ type?: string; categoryId?: string }>();
  const type = params.type === 'income' ? 'income' : 'expense';
  return <TransactionForm initialType={type} initialCategoryId={params.categoryId} />;
}
