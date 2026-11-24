import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Booking, BookingStatus, Provider, UrgencyLevel } from '../../../shared/models';
import { environment } from '../../../../environments/environment';

export interface NewBookingData {
  providerId: string;
  categoryId?: number;
  service: string;
  urgency: UrgencyLevel;
  scheduledDate: string;
  scheduledTime: string;
  address: string;
  description: string;
  estimatedPrice: number;
}

interface BookingResponse {
  id: string;
  clientId: string;
  clientName: string;
  providerId: string;
  providerName: string;
  providerAvatar?: string;
  categoryId?: number;
  categoryName?: string;
  service: string;
  urgency: string;
  status: string;
  scheduledDate: string;
  scheduledTime: string;
  address: string;
  description: string;
  estimatedPrice: number;
  finalPrice?: number;
  createdAt: string;
}

interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly http = inject(HttpClient);

  private readonly _bookings = signal<Booking[]>([]);
  private readonly _pendingBooking = signal<Partial<NewBookingData> | null>(null);
  private readonly _isLoading = signal(false);

  readonly bookings = this._bookings.asReadonly();
  readonly pendingBooking = this._pendingBooking.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();

  readonly activeBookings = computed(() =>
    this._bookings().filter(b => ['pendente', 'confirmado', 'em_andamento'].includes(b.status))
  );

  readonly completedBookings = computed(() =>
    this._bookings().filter(b => b.status === 'concluido')
  );

  setPendingBooking(data: Partial<NewBookingData> | null): void {
    this._pendingBooking.set(data);
  }

  async loadBookings(status?: BookingStatus): Promise<void> {
    this._isLoading.set(true);
    try {
      let params = new HttpParams().set('page', '0').set('size', '50');
      if (status) params = params.set('status', this.mapStatusToApi(status));

      const res = await firstValueFrom(
        this.http.get<PageResponse<BookingResponse>>(`${environment.apiUrl}/bookings/client`, { params })
      );
      const bookings = res.content.map(b => this.mapResponseToBooking(b));
      this._bookings.set(bookings);
    } finally {
      this._isLoading.set(false);
    }
  }

  async createBooking(data: NewBookingData): Promise<Booking> {
    const body = {
      providerId: data.providerId,
      categoryId: data.categoryId,
      service: data.service,
      urgency: data.urgency.toUpperCase(),
      scheduledDate: data.scheduledDate,
      scheduledTime: data.scheduledTime,
      address: data.address,
      description: data.description,
      estimatedPrice: data.estimatedPrice,
    };

    const res = await firstValueFrom(
      this.http.post<BookingResponse>(`${environment.apiUrl}/bookings`, body)
    );
    const booking = this.mapResponseToBooking(res);
    this._bookings.update(prev => [booking, ...prev]);
    return booking;
  }

  async updateBookingStatus(bookingId: string, status: BookingStatus, finalPrice?: number): Promise<void> {
    const body: Record<string, unknown> = { status: this.mapStatusToApi(status) };
    if (finalPrice != null) body['finalPrice'] = finalPrice;

    await firstValueFrom(
      this.http.patch(`${environment.apiUrl}/bookings/${bookingId}/status`, body)
    );
    this._bookings.update(prev =>
      prev.map(b => b.id === bookingId ? { ...b, status, finalPrice: finalPrice ?? b.finalPrice } : b)
    );
  }

  async cancelBooking(bookingId: string): Promise<void> {
    await this.updateBookingStatus(bookingId, 'cancelado');
  }

  private mapResponseToBooking(res: BookingResponse): Booking {
    const provider: Provider = {
      id: res.providerId,
      name: res.providerName,
      avatar: res.providerAvatar ?? 'https://i.pravatar.cc/150',
      rating: 0,
      reviewCount: 0,
      services: [],
      serviceCategories: [],
      location: { lat: 0, lng: 0 },
      address: '',
      city: '',
      bio: '',
      priceRange: { min: 0, max: 0 },
      responseTime: '',
      completedJobs: 0,
      verified: false,
      available: true,
      phone: '',
      reviews: [],
    };

    return {
      id: res.id,
      provider,
      clientId: res.clientId,
      service: res.service,
      urgency: res.urgency.toLowerCase() as UrgencyLevel,
      status: this.mapApiToStatus(res.status),
      scheduledDate: res.scheduledDate,
      scheduledTime: res.scheduledTime,
      address: res.address,
      description: res.description,
      estimatedPrice: res.estimatedPrice,
      finalPrice: res.finalPrice,
      createdAt: res.createdAt,
      paid: false,
    };
  }

  private mapStatusToApi(status: BookingStatus): string {
    const map: Record<BookingStatus, string> = {
      pendente: 'PENDING',
      confirmado: 'CONFIRMED',
      em_andamento: 'IN_PROGRESS',
      concluido: 'COMPLETED',
      cancelado: 'CANCELLED',
    };
    return map[status];
  }

  private mapApiToStatus(apiStatus: string): BookingStatus {
    const map: Record<string, BookingStatus> = {
      PENDING: 'pendente',
      CONFIRMED: 'confirmado',
      IN_PROGRESS: 'em_andamento',
      COMPLETED: 'concluido',
      CANCELLED: 'cancelado',
    };
    return map[apiStatus] ?? 'pendente';
  }
}
