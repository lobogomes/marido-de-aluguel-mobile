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

/**
 * Lê um valor digitado: "180", "180,50", "1.234,50" ou "180.5".
 * Vazio, negativo ou inválido devolve `null`.
 */
export function parsePriceInput(text: string): number | null {
  let clean = text.replace(/R\$|\s/g, '');
  if (!clean) return null;
  if (clean.includes(',')) clean = clean.replace(/\./g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Number(clean);
}

/** Valor para preencher um campo de preço: 180.5 → "180,50". */
export function priceToInput(value: number | undefined): string {
  return value == null ? '' : value.toFixed(2).replace('.', ',');
}
