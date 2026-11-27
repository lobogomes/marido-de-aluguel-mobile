import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ServiceCategory } from '../types';
import { categoryApi } from './api/categoryApi';
import { errorMessage } from './errorMessage';

type CategoryServiceValue = {
  categories: ServiceCategory[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

const CategoryContext = createContext<CategoryServiceValue | null>(null);

/** Categorias vêm de `GET /categories` uma vez por sessão do app. */
export function CategoryServiceProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCategories(await categoryApi.list());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const value = useMemo(() => ({ categories, loading, error, reload }), [categories, loading, error, reload]);

  return <CategoryContext.Provider value={value}>{children}</CategoryContext.Provider>;
}

export function useCategoryService(): CategoryServiceValue {
  const ctx = useContext(CategoryContext);
  if (!ctx) throw new Error('useCategoryService deve ser usado dentro de CategoryServiceProvider');
  return ctx;
}
