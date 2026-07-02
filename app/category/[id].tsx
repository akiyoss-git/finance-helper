import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { CategoryForm } from '@/features/categories/CategoryForm';
import { Screen } from '@/components/ui/Screen';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useDbQuery } from '@/hooks/useDbQuery';
import { categoriesRepo } from '@/database/repositories/categoriesRepo';

export default function EditCategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: category, loading } = useDbQuery(() => categoriesRepo.getById(id), [id]);

  if (loading || !category) {
    return (
      <Screen>
        <View style={{ marginTop: 40 }}>
          <SkeletonList rows={5} />
        </View>
      </Screen>
    );
  }
  return <CategoryForm existing={category} key={category.id} />;
}
