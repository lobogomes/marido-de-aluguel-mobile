import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SellerAccountCard } from '../SellerAccountCard';
import { isPaymentExpired, isPaymentOpen } from '../../utils/paymentRules';

const base = { loading: false, busy: false, error: null, connect: jest.fn(), onDisconnect: jest.fn() };

describe('SellerAccountCard', () => {
  it('sem conta conectada oferece conectar', async () => {
    const connect = jest.fn();
    await render(<SellerAccountCard {...base} connect={connect} account={{ configured: true, connected: false }} />);

    fireEvent.press(screen.getByText('Conectar Mercado Pago'));

    expect(connect).toHaveBeenCalled();
  });

  it('plataforma sem credenciais não mostra o botão', async () => {
    await render(<SellerAccountCard {...base} account={{ configured: false, connected: false }} />);

    expect(screen.queryByText('Conectar Mercado Pago')).toBeNull();
    expect(screen.getByText(/sendo configurados/)).toBeTruthy();
  });

  it('conectada em modo de teste permite desconectar', async () => {
    const onDisconnect = jest.fn();
    await render(
      <SellerAccountCard {...base} onDisconnect={onDisconnect} account={{ configured: true, connected: true, liveMode: false }} />,
    );

    expect(screen.getByText(/modo de teste/)).toBeTruthy();
    fireEvent.press(screen.getByText('Desconectar'));
    expect(onDisconnect).toHaveBeenCalled();
  });
});

describe('paymentRules', () => {
  const now = new Date('2026-12-01T15:00:00Z');

  it('vencido conforme o fuso informado', () => {
    expect(isPaymentExpired({ expiresAt: '2026-12-01T11:59-03:00' }, now)).toBe(true);
    expect(isPaymentExpired({ expiresAt: '2026-12-01T12:30-03:00' }, now)).toBe(false);
    expect(isPaymentExpired({}, now)).toBe(false);
  });

  it('aberto só se pendente e dentro da validade', () => {
    expect(isPaymentOpen({ status: 'pendente', expiresAt: '2026-12-01T12:30-03:00' }, now)).toBe(true);
    expect(isPaymentOpen({ status: 'recusado', expiresAt: '2026-12-01T12:30-03:00' }, now)).toBe(false);
    expect(isPaymentOpen({ status: 'pendente', expiresAt: '2026-12-01T11:00-03:00' }, now)).toBe(false);
  });
});
