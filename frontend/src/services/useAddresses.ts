import { useCallback, useEffect, useState } from 'react';
import { SavedAddress, SavedAddressInput } from '../types';
import { addressApi } from './api/accountApi';
import { errorMessage } from './errorMessage';

export type AddressesState = {
  addresses: SavedAddress[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  save: (input: SavedAddressInput, id?: string) => Promise<SavedAddress>;
  remove: (id: string) => Promise<void>;
};

/** Endereços salvos do usuário. Salvar ou apagar recarrega a lista (o padrão pode ter mudado). */
export function useAddresses(): AddressesState {
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setError(null);
    try {
      setAddresses(await addressApi.list());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const save = useCallback(
    async (input: SavedAddressInput, id?: string) => {
      const saved = await addressApi.save(input, id);
      await reload();
      return saved;
    },
    [reload],
  );

  const remove = useCallback(
    async (id: string) => {
      await addressApi.remove(id);
      await reload();
    },
    [reload],
  );

  return { addresses, loading, error, reload, save, remove };
}
