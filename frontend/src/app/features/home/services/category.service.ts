import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ServiceCategory } from '../../../shared/models';
import { environment } from '../../../../environments/environment';

interface CategoryApiResponse {
  id: number;
  name: string;
  icon: string;
  color: string;
  description: string;
}

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);

  private readonly _categories = signal<ServiceCategory[]>([]);
  private readonly _isLoaded = signal(false);

  readonly categories = this._categories.asReadonly();
  readonly isLoaded = this._isLoaded.asReadonly();

  async loadCategories(): Promise<ServiceCategory[]> {
    if (this._isLoaded()) return this._categories();

    const res = await firstValueFrom(
      this.http.get<CategoryApiResponse[]>(`${environment.apiUrl}/categories`)
    );

    const categories: ServiceCategory[] = res.map(c => ({
      id: String(c.id),
      name: c.name,
      icon: c.icon,
      color: c.color,
      description: c.description,
    }));

    this._categories.set(categories);
    this._isLoaded.set(true);
    return categories;
  }
}
