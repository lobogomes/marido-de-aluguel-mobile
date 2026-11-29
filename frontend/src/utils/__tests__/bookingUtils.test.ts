import { ACTION_TARGET_STATUS, bookingPrice, canCancel, canPay, canReview, providerActions } from '../bookingRules';
import { formatCurrency, formatSchedule, parsePriceInput, priceToInput, toLocalIsoDate } from '../format';
import { homeHref } from '../navigation';
import { validateOfferForm } from '../offerForm';
import { BookingStatus, ProviderBookingAction } from '../../types';

describe('bookingRules', () => {
  it.each<[BookingStatus, boolean]>([
    ['pendente', true],
    ['confirmado', true],
    ['em_andamento', false],
    ['concluido', false],
    ['cancelado', false],
  ])('canCancel(%s) = %s', (status, expected) => {
    expect(canCancel({ status })).toBe(expected);
  });

  it('só paga concluído e ainda não pago', () => {
    expect(canPay({ status: 'concluido', paid: false })).toBe(true);
    expect(canPay({ status: 'concluido', paid: true })).toBe(false);
    expect(canPay({ status: 'confirmado', paid: false })).toBe(false);
  });

  it('prefere o preço final à estimativa', () => {
    expect(bookingPrice({ estimatedPrice: 100, finalPrice: 160 })).toBe(160);
    expect(bookingPrice({ estimatedPrice: 100 })).toBe(100);
    expect(bookingPrice({})).toBeUndefined();
  });
});

describe('formatCurrency', () => {
  it('usa vírgula nos centavos e ponto nos milhares', () => {
    expect(formatCurrency(180)).toBe('R$ 180,00');
    expect(formatCurrency(1234.5)).toBe('R$ 1.234,50');
    expect(formatCurrency(1000000)).toBe('R$ 1.000.000,00');
  });

  it('sem valor fica "A combinar"', () => {
    expect(formatCurrency(undefined)).toBe('A combinar');
  });
});

describe('formatSchedule', () => {
  it('mostra data brasileira e horário', () => {
    expect(formatSchedule('2026-12-01', '14:30')).toBe('01/12/2026 às 14:30');
  });

  it('marca o que falta como a combinar', () => {
    expect(formatSchedule('', '')).toBe('Data a combinar, horário a combinar');
    expect(formatSchedule('2026-12-01', '')).toBe('01/12/2026, horário a combinar');
  });
});

describe('toLocalIsoDate', () => {
  it('usa o dia local, não o UTC', () => {
    // 23:30 local: em UTC-3 já seria o dia seguinte.
    expect(toLocalIsoDate(new Date(2026, 11, 1, 23, 30))).toBe('2026-12-01');
    expect(toLocalIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('providerActions', () => {
  it.each<[BookingStatus, ProviderBookingAction[]]>([
    ['pendente', ['aceitar', 'recusar']],
    ['confirmado', ['iniciar', 'recusar']],
    ['em_andamento', ['concluir']],
    ['concluido', []],
    ['cancelado', []],
  ])('%s → %j', (status, expected) => {
    expect(providerActions({ status })).toEqual(expected);
  });

  it('cada ação pede o status certo à API', () => {
    expect(ACTION_TARGET_STATUS).toEqual({
      aceitar: 'confirmado', recusar: 'cancelado', iniciar: 'em_andamento', concluir: 'concluido',
    });
  });
});

describe('parsePriceInput / priceToInput', () => {
  it.each<[string, number | null]>([
    ['180', 180],
    ['180,5', 180.5],
    ['1.234,50', 1234.5],
    ['R$ 99,90', 99.9],
    ['180.5', 180.5],
    ['', null],
    ['abc', null],
    ['-10', null],
    ['1,234', null],
  ])('"%s" → %s', (text, expected) => {
    expect(parsePriceInput(text)).toBe(expected);
  });

  it('formata para o campo com vírgula', () => {
    expect(priceToInput(180.5)).toBe('180,50');
    expect(priceToInput(undefined)).toBe('');
  });
});

describe('validateOfferForm', () => {
  const valid = { categoryId: '1', name: 'Tomadas', priceMin: '80', priceMax: '150' };

  it('aceita o formulário válido e converte os preços', () => {
    expect(validateOfferForm(valid)).toEqual({ errors: {}, priceMin: 80, priceMax: 150 });
  });

  it('preço em branco é "sob consulta"', () => {
    expect(validateOfferForm({ ...valid, priceMin: '', priceMax: '' }).errors).toEqual({});
  });

  it('aponta campos obrigatórios, valor inválido e mínimo maior que o máximo', () => {
    expect(validateOfferForm({ categoryId: '', name: ' ', priceMin: 'x', priceMax: '' }).errors).toEqual({
      categoryId: expect.any(String), name: expect.any(String), priceMin: expect.any(String),
    });
    expect(validateOfferForm({ ...valid, priceMin: '200' }).errors.priceMax).toBeDefined();
  });
});

describe('homeHref', () => {
  it('prestador começa nos pedidos; cliente no início', () => {
    expect(homeHref('prestador')).toBe('/(tabs)/pedidos');
    expect(homeHref('cliente')).toBe('/(tabs)');
    expect(homeHref(undefined)).toBe('/(tabs)');
  });
});

describe('canReview', () => {
  it('só concluído, pago e ainda não avaliado', () => {
    expect(canReview({ status: 'concluido', paid: true, reviewed: false })).toBe(true);
    expect(canReview({ status: 'concluido', paid: false, reviewed: false })).toBe(false);
    expect(canReview({ status: 'concluido', paid: true, reviewed: true })).toBe(false);
    expect(canReview({ status: 'em_andamento', paid: true, reviewed: false })).toBe(false);
  });
});
