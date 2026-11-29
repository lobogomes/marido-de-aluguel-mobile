/** "R$ 80" ou "Sob consulta" quando o prestador ainda não informou preço. */
export function formatPriceFrom(min: number): string {
  return min > 0 ? `R$ ${Math.round(min)}` : 'Sob consulta';
}

/** "R$ 1.234,50"; sem valor, "A combinar". */
export function formatCurrency(value: number | undefined): string {
  if (value == null) return 'A combinar';
  const [int, cents] = value.toFixed(2).split('.');
  return `R$ ${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${cents}`;
}

/** "2026-12-01" no fuso do aparelho (`toISOString` usaria UTC e viraria o dia à noite no Brasil). */
export function toLocalIsoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "01/12/2026 às 14:30"; partes ausentes viram "a combinar". */
export function formatSchedule(date: string, time: string): string {
  const [y, m, d] = date.split('-');
  const day = y && m && d ? `${d}/${m}/${y}` : 'Data a combinar';
  return time ? `${day} às ${time}` : `${day}, horário a combinar`;
}

/** "850 m" abaixo de 1 km, senão "2.3 km". */
export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}
