import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { RecurringForm } from '@/features/recurring/RecurringForm';
import { Screen } from '@/components/ui/Screen';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useDbQuery } from '@/hooks/useDbQuery';
import { recurringRepo } from '@/database/repositories/recurringRepo';

export default function EditRecurringScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: template, loading } = useDbQuery(() => recurringRepo.getById(id), [id]);

  if (loading || !template) {
    return (
      <Screen>
        <View style={{ marginTop: 40 }}>
          <SkeletonList rows={5} />
        </View>
      </Screen>
    );
  }
  return <RecurringForm existing={template} key={template.id} />;
}
