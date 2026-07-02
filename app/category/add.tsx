import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { CategoryForm } from '@/features/categories/CategoryForm';

export default function AddCategoryScreen() {
  const params = useLocalSearchParams<{ type?: string }>();
  return <CategoryForm initialType={params.type === 'income' ? 'income' : 'expense'} />;
}
