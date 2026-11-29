import { bookingPrice, canCancel, canPay } from '../bookingRules';
import { formatCurrency, formatSchedule, toLocalIsoDate } from '../format';
import { BookingStatus } from '../../types';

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
