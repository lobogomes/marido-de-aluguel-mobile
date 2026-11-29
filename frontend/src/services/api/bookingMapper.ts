import { ApiBooking, ApiCreateBookingRequest, Booking, NewBookingData } from '../../types';
import { BOOKING_STATUS_FROM_API, URGENCY_FROM_API, URGENCY_TO_API } from './enumMaps';

export function bookingFromApi(b: ApiBooking): Booking {
  return {
    id: b.id,
    provider: { id: b.providerId, name: b.providerName, avatar: b.providerAvatarUrl ?? undefined },
    clientId: b.clientId,
    clientName: b.clientName,
    service: b.service,
    urgency: URGENCY_FROM_API[b.urgency],
    status: BOOKING_STATUS_FROM_API[b.status],
    scheduledDate: b.scheduledDate ?? '',
    // O backend devolve "14:30" ou "14:30:00"; o app só mostra horas e minutos.
    scheduledTime: b.scheduledTime?.slice(0, 5) ?? '',
    address: b.address ?? '',
    description: b.description ?? '',
    estimatedPrice: b.estimatedPrice ?? undefined,
    finalPrice: b.finalPrice ?? undefined,
    createdAt: b.createdAt,
    paid: b.paid,
    reviewed: b.reviewed,
  };
}

/** Campos vazios não são enviados: a API trata ausência como "a combinar". */
export function newBookingToApi(data: NewBookingData): ApiCreateBookingRequest {
  const optional = (value: string) => value.trim() || undefined;
  return {
    providerId: data.providerId,
    service: data.service,
    urgency: URGENCY_TO_API[data.urgency],
    scheduledDate: optional(data.scheduledDate),
    scheduledTime: optional(data.scheduledTime),
    address: optional(data.address),
    description: optional(data.description),
    estimatedPrice: data.estimatedPrice > 0 ? data.estimatedPrice : undefined,
  };
}
