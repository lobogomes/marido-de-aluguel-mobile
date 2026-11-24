import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Provider, Review } from '../../../shared/models';
import { environment } from '../../../../environments/environment';

interface ProviderServiceResponse {
  id: number;
  categoryId: number;
  categoryName: string;
  serviceName: string;
  priceMin: number;
  priceMax: number;
}

interface ProviderApiResponse {
  id: string;
  userId: string;
  name: string;
  avatarUrl?: string;
  bio: string;
  responseTime: string;
  completedJobs: number;
  verified: boolean;
  available: boolean;
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
  phone?: string;
  rating: number;
  reviewCount: number;
  services: ProviderServiceResponse[];
}

interface ReviewApiResponse {
  id: string;
  bookingId: string;
  clientId: string;
  clientName: string;
  providerId: string;
  rating: number;
  comment: string;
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
export class ProviderService {
  private readonly http = inject(HttpClient);

  private readonly _providers = signal<Provider[]>([]);
  private readonly _isLoading = signal(false);

  readonly providers = this._providers.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();

  async searchProviders(options?: {
    categoryId?: string;
    query?: string;
    lat?: number;
    lng?: number;
    page?: number;
    size?: number;
    sortBy?: 'rating' | 'distance' | 'price';
  }): Promise<Provider[]> {
    this._isLoading.set(true);
    try {
      let params = new HttpParams()
        .set('page', String(options?.page ?? 0))
        .set('size', String(options?.size ?? 20));

      if (options?.categoryId) params = params.set('categoryId', options.categoryId);
      if (options?.query) params = params.set('query', options.query);
      if (options?.lat != null) params = params.set('lat', String(options.lat));
      if (options?.lng != null) params = params.set('lng', String(options.lng));

      const res = await firstValueFrom(
        this.http.get<PageResponse<ProviderApiResponse>>(`${environment.apiUrl}/providers`, { params })
      );

      const providers = res.content.map(p => this.mapToProvider(p));
      this._providers.set(providers);
      return providers;
    } finally {
      this._isLoading.set(false);
    }
  }

  async getProviderById(id: string): Promise<Provider> {
    const res = await firstValueFrom(
      this.http.get<ProviderApiResponse>(`${environment.apiUrl}/providers/${id}`)
    );
    const provider = this.mapToProvider(res);

    const reviews = await this.getProviderReviews(id);
    provider.reviews = reviews;

    return provider;
  }

  async getProviderReviews(providerId: string, page = 0): Promise<Review[]> {
    const params = new HttpParams().set('page', String(page)).set('size', '10');
    const res = await firstValueFrom(
      this.http.get<PageResponse<ReviewApiResponse>>(`${environment.apiUrl}/providers/${providerId}/reviews`, { params })
    );
    return res.content.map(r => ({
      id: r.id,
      clientName: r.clientName,
      rating: r.rating,
      comment: r.comment,
      date: r.createdAt,
      service: '',
    }));
  }

  private mapToProvider(api: ProviderApiResponse): Provider {
    const serviceNames = api.services?.map(s => s.serviceName) ?? [];
    const categoryIds = [...new Set(api.services?.map(s => s.categoryName.toLowerCase()) ?? [])];
    const prices = api.services?.flatMap(s => [s.priceMin, s.priceMax]) ?? [0];

    return {
      id: api.id,
      name: api.name,
      avatar: api.avatarUrl ?? 'https://i.pravatar.cc/150',
      rating: api.rating,
      reviewCount: api.reviewCount,
      services: serviceNames,
      serviceCategories: categoryIds,
      location: { lat: api.latitude, lng: api.longitude },
      address: api.address ?? '',
      city: api.city ?? '',
      bio: api.bio,
      priceRange: {
        min: Math.min(...prices),
        max: Math.max(...prices),
      },
      responseTime: api.responseTime,
      completedJobs: api.completedJobs,
      verified: api.verified,
      available: api.available,
      phone: api.phone ?? '',
      reviews: [],
    };
  }
}
