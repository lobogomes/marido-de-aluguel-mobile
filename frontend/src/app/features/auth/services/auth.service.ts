import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { User, UserType } from '../../../shared/models';
import { environment } from '../../../../environments/environment';

export interface RegisterData {
  name: string;
  email: string;
  phone: string;
  password: string;
  type: UserType;
  services?: string[];
}

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  userId: string;
  name: string;
  email: string;
  userType: string;
}

interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  type: string;
  avatarUrl?: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _user = signal<User | null>(null);
  private readonly _token = signal<string | null>(null);
  private readonly _refreshToken = signal<string | null>(null);
  private readonly _isLoading = signal(false);

  readonly user = this._user.asReadonly();
  readonly token = this._token.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly isAuthenticated = computed(() => !!this._user());

  constructor() {
    this.loadFromStorage();
  }

  async login(email: string, password: string): Promise<void> {
    this._isLoading.set(true);
    try {
      const res = await firstValueFrom(
        this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, { email, password })
      );
      this.handleAuthResponse(res);
    } finally {
      this._isLoading.set(false);
    }
  }

  async register(data: RegisterData): Promise<void> {
    this._isLoading.set(true);
    try {
      const res = await firstValueFrom(
        this.http.post<AuthResponse>(`${environment.apiUrl}/auth/register`, {
          name: data.name,
          email: data.email,
          phone: data.phone,
          password: data.password,
          type: data.type === 'prestador' ? 'PROVIDER' : 'CLIENT',
        })
      );
      this.handleAuthResponse(res);
    } finally {
      this._isLoading.set(false);
    }
  }

  async refreshAccessToken(): Promise<string | null> {
    const refreshToken = this._refreshToken();
    if (!refreshToken) return null;

    try {
      const res = await firstValueFrom(
        this.http.post<AuthResponse>(`${environment.apiUrl}/auth/refresh`, { refreshToken })
      );
      this.handleAuthResponse(res);
      return res.accessToken;
    } catch {
      this.logout();
      return null;
    }
  }

  async loadUserProfile(): Promise<void> {
    try {
      const profile = await firstValueFrom(
        this.http.get<UserProfileResponse>(`${environment.apiUrl}/users/me`)
      );
      this._user.update(current => ({
        ...current!,
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        avatar: profile.avatarUrl,
      }));
    } catch {
      // Profile load failure is non-critical
    }
  }

  updateUserLocally(updates: Partial<User>): void {
    this._user.update(current => current ? { ...current, ...updates } : null);
    const user = this._user();
    if (user) localStorage.setItem('auth_user', JSON.stringify(user));
  }

  logout(): void {
    this._user.set(null);
    this._token.set(null);
    this._refreshToken.set(null);
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_refresh_token');
    localStorage.removeItem('auth_user');
  }

  private handleAuthResponse(res: AuthResponse): void {
    const user: User = {
      id: res.userId,
      name: res.name,
      email: res.email,
      phone: '',
      type: res.userType === 'PROVIDER' ? 'prestador' : 'cliente',
    };
    this._user.set(user);
    this._token.set(res.accessToken);
    this._refreshToken.set(res.refreshToken);
    this.saveToStorage();
    this.loadUserProfile();
  }

  private saveToStorage(): void {
    const token = this._token();
    const refreshToken = this._refreshToken();
    const user = this._user();
    if (token) localStorage.setItem('auth_token', token);
    if (refreshToken) localStorage.setItem('auth_refresh_token', refreshToken);
    if (user) localStorage.setItem('auth_user', JSON.stringify(user));
  }

  private loadFromStorage(): void {
    const token = localStorage.getItem('auth_token');
    const refreshToken = localStorage.getItem('auth_refresh_token');
    const userJson = localStorage.getItem('auth_user');
    if (token && userJson) {
      this._token.set(token);
      this._refreshToken.set(refreshToken);
      this._user.set(JSON.parse(userJson));
    }
  }
}
