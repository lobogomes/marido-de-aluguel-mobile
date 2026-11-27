import { ApiCategory, ServiceCategory } from '../../types';
import { apiRequest } from './apiClient';

/** Na API o id é numérico; no app, o mesmo id em texto. */
export const categoryFromApi = (c: ApiCategory): ServiceCategory => ({
  id: String(c.id),
  name: c.name,
  icon: c.icon,
  color: c.color,
  description: c.description ?? '',
});

export const categoryApi = {
  async list(): Promise<ServiceCategory[]> {
    const data = await apiRequest<ApiCategory[]>('/categories', { auth: false });
    return data.map(categoryFromApi);
  },
};
