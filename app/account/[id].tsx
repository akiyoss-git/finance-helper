import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { AccountForm } from '@/features/accounts/AccountForm';
import { Screen } from '@/components/ui/Screen';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useDbQuery } from '@/hooks/useDbQuery';
import { accountsRepo } from '@/database/repositories/accountsRepo';

export default function EditAccountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: account, loading } = useDbQuery(() => accountsRepo.getById(id), [id]);

  if (loading || !account) {
    return (
      <Screen>
        <View style={{ marginTop: 40 }}>
          <SkeletonList rows={5} />
        </View>
      </Screen>
    );
  }
  return <AccountForm existing={account} key={account.id} />;
}
