import React, { ReactElement } from 'react';
import { FlatList, RefreshControl, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';
import { PaginatedListState } from '../services/usePaginatedList';
import { Booking } from '../types';
import { ErrorState } from './ErrorState';
import { LoadingState } from './LoadingState';

type Props = {
  list: PaginatedListState<Booking>;
  renderItem: (booking: Booking) => ReactElement;
  empty: ReactElement;
};

/** Lista paginada de agendamentos: carregando, erro, puxar para atualizar e rolagem infinita. */
export function BookingList({ list, renderItem, empty }: Props) {
  if (list.loading) return <LoadingState fullScreen />;
  if (list.error && list.items.length === 0) {
    return <ErrorState message={list.error} onRetry={list.reload} fullScreen />;
  }

  return (
    <FlatList
      data={list.items}
      keyExtractor={b => b.id}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} colors={[Colors.primary]} />
      }
      onEndReached={list.loadMore}
      onEndReachedThreshold={0.4}
      renderItem={({ item }) => renderItem(item)}
      ListFooterComponent={list.loadingMore ? <LoadingState /> : undefined}
      ListEmptyComponent={empty}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, flexGrow: 1 },
});
