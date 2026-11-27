import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useProviderSearch } from '../useProviderSearch';
import { useProviderService } from '../ProviderService';
import { useLocationService } from '../LocationService';
import { ApiError } from '../api/apiClient';
import { Page, Provider } from '../../types';

jest.mock('../ProviderService', () => ({ useProviderService: jest.fn() }));
jest.mock('../LocationService', () => ({ useLocationService: jest.fn() }));

const search = jest.fn();
(useProviderService as jest.Mock).mockReturnValue({ search });
const location = useLocationService as jest.Mock;

const p = (id: string) => ({ id, name: id }) as Provider;
const page = (ids: string[], n: number, hasMore: boolean): Page<Provider> => ({
  items: ids.map(p), page: n, totalItems: 3, hasMore,
});

beforeEach(() => {
  search.mockReset();
  location.mockReturnValue({ status: 'granted' });
});

describe('useProviderSearch', () => {
  it('espera a resposta da permissão de localização antes de buscar', async () => {
    location.mockReturnValue({ status: 'loading' });

    await renderHook(() => useProviderSearch());

    expect(search).not.toHaveBeenCalled();
  });

  it('carrega a primeira página e acrescenta a próxima', async () => {
    search.mockResolvedValueOnce(page(['a', 'b'], 0, true)).mockResolvedValueOnce(page(['c'], 1, false));

    const { result } = await renderHook(() => useProviderSearch({ categoryId: '2', radiusKm: 10 }));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(search).toHaveBeenCalledWith({ categoryId: '2', radiusKm: 10, page: 0, size: undefined });
    expect(result.current.providers.map((x: Provider) => x.id)).toEqual(['a', 'b']);

    await act(() => result.current.loadMore());

    expect(search).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }));
    expect(result.current.providers.map((x: Provider) => x.id)).toEqual(['a', 'b', 'c']);
    expect(result.current.hasMore).toBe(false);
  });

  it('não pede outra página quando não há mais', async () => {
    search.mockResolvedValue(page(['a'], 0, false));

    const { result } = await renderHook(() => useProviderSearch());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(() => result.current.loadMore());

    expect(search).toHaveBeenCalledTimes(1);
  });

  it('mostra a mensagem do erro da API', async () => {
    search.mockRejectedValue(new ApiError(0, 'Sem conexão com o servidor.'));

    const { result } = await renderHook(() => useProviderSearch());

    await waitFor(() => expect(result.current.error).toBe('Sem conexão com o servidor.'));
    expect(result.current.loading).toBe(false);
  });

  it('trocar a categoria busca de novo a partir da página 0', async () => {
    search.mockResolvedValue(page(['a'], 0, false));

    const { result, rerender } = await renderHook((props: { categoryId: string }) => useProviderSearch(props), {
      initialProps: { categoryId: '1' },
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await rerender({ categoryId: '2' }); });

    await waitFor(() => expect(search).toHaveBeenLastCalledWith(expect.objectContaining({ categoryId: '2', page: 0 })));
  });
});
