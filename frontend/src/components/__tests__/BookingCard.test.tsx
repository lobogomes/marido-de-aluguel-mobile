import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { BookingCard } from '../BookingCard';
import { Booking } from '../../types';

const booking = (over: Partial<Booking> = {}): Booking => ({
  id: 'b1',
  provider: { id: 'p1', name: 'Carlos Silva' },
  clientId: 'u1',
  clientName: 'Ana Cliente',
  service: 'Trocar chuveiro',
  urgency: 'normal',
  status: 'pendente',
  scheduledDate: '2026-12-01',
  scheduledTime: '14:30',
  address: 'Rua A, 1',
  description: '',
  estimatedPrice: 150,
  createdAt: '2026-11-29T10:00:00',
  paid: false,
  reviewed: false,
  ...over,
});

describe('BookingCard', () => {
  it('mostra data formatada e valor estimado', async () => {
    await render(<BookingCard booking={booking()} />);

    expect(screen.getByText('01/12/2026 às 14:30')).toBeTruthy();
    expect(screen.getByText('Total estimado')).toBeTruthy();
    expect(screen.getByText('R$ 150,00')).toBeTruthy();
  });

  it('mostra as ações recebidas e chama o callback', async () => {
    const onPress = jest.fn();
    await render(<BookingCard booking={booking()} actions={[{ label: 'Aceitar', onPress }]} />);

    fireEvent.press(screen.getByText('Aceitar'));

    expect(onPress).toHaveBeenCalled();
  });

  it('ação desabilitada não dispara', async () => {
    const onPress = jest.fn();
    await render(<BookingCard booking={booking()} actions={[{ label: 'Cancelar', onPress, disabled: true }]} />);

    fireEvent.press(screen.getByText('Cancelar'));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('cliente vê o prestador; prestador vê o cliente e a descrição', async () => {
    const b = booking({ description: 'Chuveiro queimou' });
    const { rerender } = await render(<BookingCard booking={b} />);
    expect(screen.getByText('Carlos Silva')).toBeTruthy();
    expect(screen.queryByText('Chuveiro queimou')).toBeNull();

    await rerender(<BookingCard booking={b} perspective="prestador" />);
    expect(screen.getByText('Ana Cliente')).toBeTruthy();
    expect(screen.getByText('Chuveiro queimou')).toBeTruthy();
  });

  it('pagamento pendente só aparece em concluído não pago', async () => {
    const { rerender } = await render(<BookingCard booking={booking({ status: 'confirmado' })} />);
    expect(screen.queryByText('Pagamento pendente')).toBeNull();

    await rerender(<BookingCard booking={booking({ status: 'concluido', finalPrice: 160 })} />);
    expect(screen.getByText('Pagamento pendente')).toBeTruthy();
    expect(screen.getByText('Total')).toBeTruthy();
    expect(screen.getByText('R$ 160,00')).toBeTruthy();

    await rerender(<BookingCard booking={booking({ status: 'concluido', finalPrice: 160, paid: true })} />);
    expect(screen.queryByText('Pagamento pendente')).toBeNull();
    expect(screen.getByText('Pago')).toBeTruthy();
  });
});
