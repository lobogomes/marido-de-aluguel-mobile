import { FilterOptions, Provider } from '../types';

/** Ordena sem alterar a lista original. Sem distância conhecida, o prestador vai para o fim. */
export function sortProviders(list: Provider[], sortBy: FilterOptions['sortBy']): Provider[] {
  const copy = [...list];
  copy.sort((a, b) => {
    if (sortBy === 'avaliacao') return b.rating - a.rating;
    if (sortBy === 'distancia') return (a.distance ?? Infinity) - (b.distance ?? Infinity);
    return (a.priceRange.min || Infinity) - (b.priceRange.min || Infinity);
  });
  return copy;
}

/**
 * Filtros aplicados nos itens já carregados: texto (o backend ainda não busca por texto)
 * e avaliação mínima. Categoria e raio vão para a API.
 */
export function filterProviders(list: Provider[], text: string, minRating: number): Provider[] {
  const q = text.trim().toLowerCase();
  return list.filter(
    p =>
      p.rating >= minRating &&
      (!q || p.name.toLowerCase().includes(q) || p.services.some(s => s.toLowerCase().includes(q))),
  );
}
