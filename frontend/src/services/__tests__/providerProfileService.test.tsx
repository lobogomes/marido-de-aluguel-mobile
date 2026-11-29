import React, { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ProviderProfileServiceProvider, useProviderProfileService } from '../ProviderProfileService';
import { useAuthService } from '../AuthService';
import { providerProfileApi } from '../api/providerProfileApi';
import { Provider, ProviderOffer } from '../../types';

jest.mock('../AuthService', () => ({ useAuthService: jest.fn() }));
jest.mock('../api/providerProfileApi', () => ({
  providerProfileApi: {
    getMine: jest.fn(), create: jest.fn(), update: jest.fn(),
    addOffer: jest.fn(), updateOffer: jest.fn(), removeOffer: jest.fn(),
  },
}));
const api = providerProfileApi as jest.Mocked<typeof providerProfileApi>;
const auth = useAuthService as jest.Mock;

const wrapper = ({ children }: { children: ReactNode }) => (
  <ProviderProfileServiceProvider>{children}</ProviderProfileServiceProvider>
);

const offer = (id: string, over: Partial<ProviderOffer> = {}): ProviderOffer =>
  ({ id, categoryId: '1', categoryName: 'Elétrica', name: `Serviço ${id}`, priceMin: 100, ...over });
const profile = (offers: ProviderOffer[] = []): Provider =>
  ({ id: 'p1', name: 'Carlos', offers, services: offers.map(o => o.name) }) as Provider;

beforeEach(() => {
  jest.clearAllMocks();
  auth.mockReturnValue({ user: { id: 'u1', type: 'prestador' } });
});

describe('ProviderProfileService', () => {
  it('cliente não consulta o perfil de prestador', async () => {
    auth.mockReturnValue({ user: { id: 'u1', type: 'cliente' } });

    const { result } = await renderHook(() => useProviderProfileService(), { wrapper });

    expect(result.current.status).toBe('idle');
    expect(api.getMine).not.toHaveBeenCalled();
  });

  it('prestador sem perfil fica "missing" e o primeiro save cria', async () => {
    api.getMine.mockResolvedValue(null);
    api.create.mockResolvedValue(profile());

    const { result } = await renderHook(() => useProviderProfileService(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('missing'));

    const input = { bio: 'x', responseTime: '', location: null, available: true };
    await act(() => result.current.saveProfile(input));

    expect(api.create).toHaveBeenCalledWith(input);
    expect(api.update).not.toHaveBeenCalled();
    expect(result.current.status).toBe('ready');
  });

  it('com perfil, salvar atualiza', async () => {
    api.getMine.mockResolvedValue(profile());
    api.update.mockResolvedValue(profile());

    const { result } = await renderHook(() => useProviderProfileService(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(() => result.current.saveProfile({ bio: '', responseTime: '', location: null, available: false }));

    expect(api.update).toHaveBeenCalled();
    expect(api.create).not.toHaveBeenCalled();
  });

  it('adicionar, editar e remover serviço atualiza o perfil local', async () => {
    api.getMine.mockResolvedValue(profile([offer('1')]));
    api.addOffer.mockResolvedValue(offer('2', { name: 'Chuveiro', priceMin: 50 }));
    api.updateOffer.mockResolvedValue(offer('1', { name: 'Tomadas' }));
    api.removeOffer.mockResolvedValue();

    const { result } = await renderHook(() => useProviderProfileService(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('ready'));

    await act(() => result.current.saveOffer({ categoryId: '1', name: 'Chuveiro', priceMin: 50 }));
    expect(result.current.profile?.services).toEqual(['Serviço 1', 'Chuveiro']);
    expect(result.current.profile?.priceRange.min).toBe(50);

    await act(() => result.current.saveOffer({ categoryId: '1', name: 'Tomadas' }, '1'));
    expect(api.updateOffer).toHaveBeenCalledWith('1', { categoryId: '1', name: 'Tomadas' });
    expect(result.current.profile?.services).toEqual(['Tomadas', 'Chuveiro']);

    await act(() => result.current.removeOffer('2'));
    expect(result.current.profile?.offers.map(o => o.id)).toEqual(['1']);
  });

  it('erro ao carregar fica em "error" com a mensagem', async () => {
    const { ApiError } = jest.requireActual('../api/apiClient');
    api.getMine.mockRejectedValue(new ApiError(0, 'Sem conexão com o servidor.'));

    const { result } = await renderHook(() => useProviderProfileService(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toBe('Sem conexão com o servidor.');
  });
});
