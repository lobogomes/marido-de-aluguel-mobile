import { parsePriceInput } from './format';

export type OfferFormErrors = Partial<Record<'categoryId' | 'name' | 'priceMin' | 'priceMax', string>>;

/** Validação local antes de enviar; a API repete as mesmas regras. */
export function validateOfferForm(form: { categoryId: string; name: string; priceMin: string; priceMax: string }) {
  const errors: OfferFormErrors = {};
  const min = parsePriceInput(form.priceMin);
  const max = parsePriceInput(form.priceMax);

  if (!form.categoryId) errors.categoryId = 'Escolha a categoria.';
  if (!form.name.trim()) errors.name = 'Informe o nome do serviço.';
  if (form.priceMin.trim() && min == null) errors.priceMin = 'Valor inválido.';
  if (form.priceMax.trim() && max == null) errors.priceMax = 'Valor inválido.';
  if (min != null && max != null && min > max) errors.priceMax = 'O máximo não pode ser menor que o mínimo.';

  return { errors, priceMin: min ?? undefined, priceMax: max ?? undefined };
}
