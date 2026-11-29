import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { Booking, BookingStatus, UrgencyLevel } from '../types';
import { bookingPrice, canCancel, canPay } from '../utils/bookingRules';
import { formatCurrency, formatSchedule } from '../utils/format';
import { Avatar } from './Avatar';

const STATUS_LABELS: Record<BookingStatus, string> = {
  pendente: 'Aguardando confirmação',
  confirmado: 'Confirmado',
  em_andamento: 'Em andamento',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

const URGENCY_LABELS: Record<UrgencyLevel, string> = {
  normal: 'Normal',
  urgente: 'Urgente',
  emergencia: 'Emergência',
};

type Props = {
  booking: Booking;
  onPress?: () => void;
  /** Sem esta prop o botão "Cancelar" não aparece. */
  onCancel?: () => void;
  /** Desabilita o "Cancelar" enquanto o pedido está em andamento. */
  cancelling?: boolean;
};

export function BookingCard({ booking, onPress, onCancel, cancelling = false }: Props) {
  const statusColor = Colors.status[booking.status];
  const urgencyColor = Colors.urgency[booking.urgency];
  const showCancel = onCancel && canCancel(booking);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} disabled={!onPress} activeOpacity={0.85}>
      <View style={styles.header}>
        <Avatar name={booking.provider.name} uri={booking.provider.avatar} size={48} style={styles.avatar} />
        <View style={styles.headerInfo}>
          <Text style={styles.providerName}>{booking.provider.name}</Text>
          <Text style={styles.service}>{booking.service}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${statusColor}20` }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {STATUS_LABELS[booking.status]}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={15} color={Colors.textSecondary} />
          <Text style={styles.detailText}>
            {formatSchedule(booking.scheduledDate, booking.scheduledTime)}
          </Text>
        </View>
        {booking.address ? (
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={15} color={Colors.textSecondary} />
            <Text style={styles.detailText} numberOfLines={1}>{booking.address}</Text>
          </View>
        ) : null}
        <View style={styles.detailRow}>
          <Ionicons name="warning-outline" size={15} color={urgencyColor} />
          <Text style={[styles.detailText, { color: urgencyColor, fontWeight: '600' }]}>
            {URGENCY_LABELS[booking.urgency]}
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View>
          <Text style={styles.priceLabel}>{booking.finalPrice != null ? 'Total' : 'Total estimado'}</Text>
          <Text style={styles.price}>{formatCurrency(bookingPrice(booking))}</Text>
        </View>
        {canPay(booking) && (
          <View style={styles.unpaidBadge}>
            <Ionicons name="card-outline" size={14} color={Colors.danger} />
            <Text style={styles.unpaidText}>Pagamento pendente</Text>
          </View>
        )}
        {booking.paid && (
          <View style={styles.paidBadge}>
            <Ionicons name="checkmark-circle-outline" size={14} color={Colors.success} />
            <Text style={styles.paidText}>Pago</Text>
          </View>
        )}
        {showCancel && (
          <TouchableOpacity
            style={[styles.cancelBtn, cancelling && styles.cancelBtnDisabled]}
            onPress={onCancel}
            disabled={cancelling}
            accessibilityRole="button"
          >
            <Text style={styles.cancelText}>{cancelling ? 'Cancelando…' : 'Cancelar'}</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    marginRight: 12,
  },
  headerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  service: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 12,
  },
  details: {
    gap: 7,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  detailText: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  priceLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  price: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  unpaidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF0F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  unpaidText: {
    fontSize: 12,
    color: Colors.danger,
    fontWeight: '600',
  },
  paidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E8F8F1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  paidText: {
    fontSize: 12,
    color: Colors.success,
    fontWeight: '600',
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.danger,
  },
  cancelBtnDisabled: { opacity: 0.5 },
  cancelText: {
    fontSize: 12,
    color: Colors.danger,
    fontWeight: '700',
  },
});
