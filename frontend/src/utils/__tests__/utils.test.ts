import { distanceKm } from '../geo';
import { formatDistance, formatPriceFrom } from '../format';
import { filterProviders, sortProviders } from '../providerFilters';
import { initialsOf } from '../../components/Avatar';
import { Provider } from '../../types';

const provider = (over: Partial<Provider>): Provider => ({
  id: 'x', name: 'Fulano', rating: 0, reviewCount: 0, services: [], serviceCategories: [],
  bio: '', priceRange: { min: 0, max: 0 }, responseTime: '', completedJobs: 0,
  verified: false, available: true, acceptingBookings: true, offers: [], ...over,
});

describe('distanceKm', () => {
  it('é zero no mesmo ponto e ~111 km por grau de latitude', () => {
    expect(distanceKm({ lat: -23.5, lng: -46.6 }, { lat: -23.5, lng: -46.6 })).toBe(0);
    expect(distanceKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111.19, 1);
  });
});

describe('format', () => {
  it('preço', () => {
    expect(formatPriceFrom(80)).toBe('R$ 80');
    expect(formatPriceFrom(0)).toBe('Sob consulta');
  });

  it('distância', () => {
    expect(formatDistance(0.85)).toBe('850 m');
    expect(formatDistance(2.345)).toBe('2.3 km');
  });
});

describe('providerFilters', () => {
  const a = provider({ id: 'a', name: 'Ana Eletricista', rating: 4.9, distance: 5, priceRange: { min: 0, max: 0 } });
  const b = provider({ id: 'b', name: 'Bruno', services: ['Pintura'], rating: 3.5, priceRange: { min: 100, max: 0 } });
  const c = provider({ id: 'c', name: 'Caio', rating: 4.2, distance: 1, priceRange: { min: 50, max: 0 } });

  it('ordena por avaliação, distância (sem distância no fim) e preço (sob consulta no fim)', () => {
    expect(sortProviders([a, b, c], 'avaliacao').map(p => p.id)).toEqual(['a', 'c', 'b']);
    expect(sortProviders([a, b, c], 'distancia').map(p => p.id)).toEqual(['c', 'a', 'b']);
    expect(sortProviders([a, b, c], 'preco').map(p => p.id)).toEqual(['c', 'b', 'a']);
  });

  it('não altera a lista original', () => {
    const list = [a, b, c];
    sortProviders(list, 'distancia');
    expect(list.map(p => p.id)).toEqual(['a', 'b', 'c']);
  });

  it('filtra por nome, serviço e avaliação mínima', () => {
    expect(filterProviders([a, b, c], 'pint', 0).map(p => p.id)).toEqual(['b']);
    expect(filterProviders([a, b, c], 'ana', 0).map(p => p.id)).toEqual(['a']);
    expect(filterProviders([a, b, c], '', 4).map(p => p.id)).toEqual(['a', 'c']);
  });
});

describe('initialsOf', () => {
  it('usa até duas iniciais', () => {
    expect(initialsOf('carlos da silva')).toBe('CD');
    expect(initialsOf('  Ana ')).toBe('A');
  });
});
