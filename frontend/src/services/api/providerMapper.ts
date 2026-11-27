import { ApiProvider, ApiReview, Coordinates, Provider, Review } from '../../types';
import { distanceKm } from '../../utils/geo';

function priceRangeOf(services: ApiProvider['services']): Provider['priceRange'] {
  const mins = services.map(s => s.priceMin).filter((p): p is number => p != null);
  const maxs = services.map(s => s.priceMax ?? s.priceMin).filter((p): p is number => p != null);
  return {
    min: mins.length ? Math.min(...mins) : 0,
    max: maxs.length ? Math.max(...maxs) : 0,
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
    services: p.services.map(s => s.serviceName),
    serviceCategories: [...new Set(p.services.map(s => String(s.categoryId)))],
    location,
    distance: location && userCoords ? distanceKm(userCoords, location) : undefined,
    bio: p.bio ?? '',
    priceRange: priceRangeOf(p.services),
    responseTime: p.responseTime ?? '—',
    completedJobs: p.completedJobs,
    verified: p.verified,
    available: p.available,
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
