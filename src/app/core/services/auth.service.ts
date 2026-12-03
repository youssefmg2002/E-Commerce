import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  rePassword: string;
  phone: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface VerifyResetCodeRequest {
  resetCode: string;
}

export interface ResetPasswordRequest {
  email: string;
  newPassword: string;
}

export interface AuthUser {
  id?: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
}

export interface AuthResponse {
  message: string;
  user?: AuthUser;
  token?: string;
}

export interface UpdateProfileRequest {
  name: string;
  email: string;
  phone: string;
}

export interface UpdateProfileResponse {
  message: string;
  user?: AuthUser;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  password: string;
  rePassword: string;
}

export interface ChangePasswordResponse {
  message: string;
  user?: AuthUser;
  token?: string;
}

const TOKEN_KEY = 'token';
const USER_KEY = 'user';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly _token = signal<string | null>(null);
  private readonly _currentUser = signal<AuthUser | null>(null);

  readonly token = this._token.asReadonly();
  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoggedIn = computed(() => Boolean(this._token()));
  readonly userId = computed<string | null>(() => {
    const user = this._currentUser();
    if (user?.id) return user.id;
    const token = this._token();
    return token ? (this.decodeTokenPayload(token)?.id ?? null) : null;
  });

  constructor() {
    this.restoreSession();
  }

  register(payload: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.baseUrl}/v1/auth/signup`, payload);
  }

  login(payload: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.baseUrl}/v1/auth/signin`, payload);
  }

  forgotPassword(payload: ForgotPasswordRequest): Observable<{ statusMsg: string; message: string }> {
    return this.http.post<{ statusMsg: string; message: string }>(
      `${environment.baseUrl}/v1/auth/forgotPasswords`,
      payload,
    );
  }

  verifyResetCode(payload: VerifyResetCodeRequest): Observable<{ status: string }> {
    return this.http.post<{ status: string }>(
      `${environment.baseUrl}/v1/auth/verifyResetCode`,
      payload,
    );
  }

  resetPassword(payload: ResetPasswordRequest): Observable<{ token?: string; message?: string }> {
    return this.http.put<{ token?: string; message?: string }>(
      `${environment.baseUrl}/v1/auth/resetPassword`,
      payload,
    );
  }

  updateProfile(payload: UpdateProfileRequest): Observable<UpdateProfileResponse> {
    return this.http.put<UpdateProfileResponse>(
      `${environment.baseUrl}/v1/users/updateMe/`,
      payload,
    );
  }

  changePassword(payload: ChangePasswordRequest): Observable<ChangePasswordResponse> {
    return this.http.put<ChangePasswordResponse>(
      `${environment.baseUrl}/v1/users/changeMyPassword`,
      payload,
    );
  }

  updateCurrentUser(partial: Partial<AuthUser>): void {
    const current = this._currentUser();
    const token = this._token();
    const decoded = token ? this.decodeUserFromToken(token) : null;
    const updated: AuthUser = {
      id: partial.id ?? current?.id ?? decoded?.id,
      name: partial.name ?? current?.name ?? decoded?.name ?? '',
      email: partial.email ?? current?.email ?? decoded?.email ?? '',
      role: partial.role ?? current?.role ?? decoded?.role ?? 'user',
      phone: partial.phone ?? current?.phone,
    };

    this._currentUser.set(updated);

    if (!isPlatformBrowser(this.platformId)) return;

    const storage = localStorage.getItem(TOKEN_KEY)
      ? localStorage
      : sessionStorage.getItem(TOKEN_KEY)
        ? sessionStorage
        : localStorage;
    storage.setItem(USER_KEY, JSON.stringify(updated));
  }

  updateSessionToken(token: string, user?: Partial<AuthUser>): void {
    this._token.set(token);

    if (user) {
      this.updateCurrentUser(user);
    }

    if (!isPlatformBrowser(this.platformId)) return;

    const storage = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
    storage.setItem(TOKEN_KEY, token);
  }

  setSession(response: AuthResponse, rememberMe: boolean): void {
    const token = response.token ?? null;
    const user = response.user ?? (token ? this.decodeUserFromToken(token) : null);

    this._token.set(token);
    this._currentUser.set(user);

    if (!isPlatformBrowser(this.platformId)) return;

    const primaryStorage = rememberMe ? localStorage : sessionStorage;
    const secondaryStorage = rememberMe ? sessionStorage : localStorage;

    secondaryStorage.removeItem(TOKEN_KEY);
    secondaryStorage.removeItem(USER_KEY);

    if (token) {
      primaryStorage.setItem(TOKEN_KEY, token);
    }
    if (user) {
      primaryStorage.setItem(USER_KEY, JSON.stringify(user));
    }
  }

  logout(): void {
    this._token.set(null);
    this._currentUser.set(null);

    if (!isPlatformBrowser(this.platformId)) return;

    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  }

  private restoreSession(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const token = localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
    if (!token) return;

    this._token.set(token);

    const rawUser = localStorage.getItem(USER_KEY) ?? sessionStorage.getItem(USER_KEY);
    if (rawUser) {
      try {
        this._currentUser.set(JSON.parse(rawUser) as AuthUser);
        return;
      } catch {
        // Fall back to JWT payload decoding if stored JSON is corrupted
      }
    }

    this._currentUser.set(this.decodeUserFromToken(token));
  }

  private decodeTokenPayload(
    token: string,
  ): { id?: string; name?: string; email?: string; role?: string } | null {
    try {
      const payloadSegment = token.split('.')[1];
      if (!payloadSegment) return null;
      const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
      const json = atob(base64);
      return JSON.parse(json) as { id?: string; name?: string; email?: string; role?: string };
    } catch {
      return null;
    }
  }

  private decodeUserFromToken(token: string): AuthUser | null {
    const payload = this.decodeTokenPayload(token);
    if (!payload?.name) return null;
    return {
      id: payload.id,
      name: payload.name,
      email: payload.email ?? '',
      role: payload.role ?? 'user',
    };
  }
}
