/** "R$ 80" ou "Sob consulta" quando o prestador ainda não informou preço. */
export function formatPriceFrom(min: number): string {
  return min > 0 ? `R$ ${Math.round(min)}` : 'Sob consulta';
}

/** "850 m" abaixo de 1 km, senão "2.3 km". */
export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}
