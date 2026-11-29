import {
  ApiProvider,
  ApiProviderProfileRequest,
  ApiProviderService,
  ApiProviderServiceRequest,
  ApiReview,
  Coordinates,
  Provider,
  ProviderOffer,
  ProviderOfferInput,
  ProviderProfileInput,
  Review,
} from '../../types';
import { distanceKm } from '../../utils/geo';

type OfferSummary = Pick<Provider, 'offers' | 'services' | 'serviceCategories' | 'priceRange'>;

/** Campos do prestador derivados da lista de serviços; usado também ao editar os serviços. */
export function summarizeOffers(offers: ProviderOffer[]): OfferSummary {
  const mins = offers.map(o => o.priceMin).filter((p): p is number => p != null);
  const maxs = offers.map(o => o.priceMax ?? o.priceMin).filter((p): p is number => p != null);
  return {
    offers,
    services: offers.map(o => o.name),
    serviceCategories: [...new Set(offers.map(o => o.categoryId))],
    priceRange: {
      min: mins.length ? Math.min(...mins) : 0,
      max: maxs.length ? Math.max(...maxs) : 0,
    },
  };
}

/** [userCoords] serve para calcular a distância até o prestador. */
export function providerFromApi(p: ApiProvider, userCoords?: Coordinates | null): Provider {
  const location = p.latitude != null && p.longitude != null ? { lat: p.latitude, lng: p.longitude } : undefined;

  return {
    id: p.id,
    name: p.name,
    avatar: p.avatarUrl ?? undefined,
    rating: p.rating,
    reviewCount: p.reviewCount,
    location,
    distance: location && userCoords ? distanceKm(userCoords, location) : undefined,
    bio: p.bio ?? '',
    responseTime: p.responseTime ?? '',
    completedJobs: p.completedJobs,
    verified: p.verified,
    available: p.available,
    acceptingBookings: p.acceptingBookings,
    ...summarizeOffers(p.services.map(offerFromApi)),
  };
}

export function reviewFromApi(r: ApiReview): Review {
  return {
    id: r.id,
    clientName: r.clientName,
    rating: r.rating,
    comment: r.comment ?? '',
    date: r.createdAt.slice(0, 10),
  };
}

export function offerFromApi(s: ApiProviderService): ProviderOffer {
  return {
    id: String(s.id),
    categoryId: String(s.categoryId),
    categoryName: s.categoryName,
    name: s.serviceName,
    priceMin: s.priceMin ?? undefined,
    priceMax: s.priceMax ?? undefined,
  };
}

export function offerToApi(o: ProviderOfferInput): ApiProviderServiceRequest {
  return {
    categoryId: Number(o.categoryId),
    serviceName: o.name.trim(),
    priceMin: o.priceMin ?? null,
    priceMax: o.priceMax ?? null,
  };
}

/** Textos vazios viram `null` para a API limpar o campo. */
export function profileToApi(p: ProviderProfileInput): ApiProviderProfileRequest {
  return {
    bio: p.bio.trim() || null,
    responseTime: p.responseTime.trim() || null,
    latitude: p.location?.lat ?? null,
    longitude: p.location?.lng ?? null,
    available: p.available,
  };
}
