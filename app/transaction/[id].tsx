import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';
import { TransactionForm } from '@/features/transactions/TransactionForm';
import { Screen } from '@/components/ui/Screen';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useDbQuery } from '@/hooks/useDbQuery';
import { transactionsRepo } from '@/database/repositories/transactionsRepo';
import { useTheme } from '@/theme/ThemeProvider';

export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { data: tx, loading } = useDbQuery(() => transactionsRepo.getById(id), [id]);

  React.useEffect(() => {
    // Transfers are edited via the transfer screen.
    if (tx && tx.type === 'transfer') {
      router.replace(`/account/transfer?id=${tx.id}` as never);
    }
  }, [tx, router]);

  if (loading || !tx) {
    return (
      <Screen>
        <View style={{ marginTop: 40 }}>
          <SkeletonList rows={5} />
        </View>
      </Screen>
    );
  }
  if (tx.type === 'transfer') {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }
  return <TransactionForm existing={tx} />;
}
