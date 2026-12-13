import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { catchError, firstValueFrom, map, Observable, of, tap } from 'rxjs';
import {
  AuthProvidersConfig,
  AuthSuccessResponse,
  LoginPayload,
  LoginResponse,
  OtpRequestPayload,
  OtpSentResponse,
  OtpVerifyPayload,
  RegisterPayload,
  RegisterResponse,
  SessionItem,
  UserProfile,
} from './auth.models';

export const DEFAULT_PROVIDERS_CONFIG: AuthProvidersConfig = {
  passwordLogin: true,
  selfRegistration: true,
  ssoProviders: [
    { key: 'google', displayName: 'Google', type: 'oidc' },
    { key: 'gitlab', displayName: 'GitLab', type: 'oidc' },
    { key: 'github', displayName: 'GitHub', type: 'github' },
    { key: 'entra', displayName: 'Microsoft', type: 'oidc' },
  ],
  externalProviders: [{ key: 'firebase', displayName: 'Firebase Auth' }],
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly _user = signal<UserProfile | null>(null);
  private readonly _providers = signal<AuthProvidersConfig>(DEFAULT_PROVIDERS_CONFIG);
  private readonly _initialized = signal(false);

  private bootstrapPromise: Promise<UserProfile | null> | null = null;

  readonly user = this._user.asReadonly();
  readonly providers = this._providers.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);
  readonly isInitialized = this._initialized.asReadonly();

  ensureCsrfToken(): Observable<string> {
    return this.http
      .get<{ csrfToken: string }>('/api/v1/auth/csrf')
      .pipe(map((res) => res.csrfToken));
  }

  loadProviders(): Observable<AuthProvidersConfig> {
    return this.http.get<Partial<AuthProvidersConfig>>('/api/v1/auth/providers').pipe(
      map((remote) => ({
        passwordLogin: remote.passwordLogin ?? DEFAULT_PROVIDERS_CONFIG.passwordLogin,
        selfRegistration: remote.selfRegistration ?? DEFAULT_PROVIDERS_CONFIG.selfRegistration,
        ssoProviders:
          remote.ssoProviders && remote.ssoProviders.length > 0
            ? remote.ssoProviders
            : DEFAULT_PROVIDERS_CONFIG.ssoProviders,
        externalProviders:
          remote.externalProviders && remote.externalProviders.length > 0
            ? remote.externalProviders
            : DEFAULT_PROVIDERS_CONFIG.externalProviders,
      })),
      tap((config) => this._providers.set(config)),
      catchError(() => of(this._providers())),
    );
  }

  async bootstrapSession(force = false): Promise<UserProfile | null> {
    if (!isPlatformBrowser(this.platformId)) {
      this._initialized.set(true);
      return null;
    }

    if (this._initialized() && !force) {
      return this._user();
    }

    if (this.bootstrapPromise && !force) {
      return this.bootstrapPromise;
    }

    this.bootstrapPromise = firstValueFrom(
      this.http.get<UserProfile>('/api/v1/auth/me').pipe(
        tap((profile) => {
          this._user.set(profile);
          this._initialized.set(true);
        }),
        catchError(() => {
          this._user.set(null);
          this._initialized.set(true);
          return of(null);
        }),
      ),
    ).finally(() => {
      this.bootstrapPromise = null;
    });

    return this.bootstrapPromise;
  }

  login(payload: LoginPayload): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/v1/auth/login', payload).pipe(
      tap((res) => {
        if (res.status === 'authenticated') {
          this._user.set(res.user);
          this._initialized.set(true);
        }
      }),
    );
  }

  register(payload: RegisterPayload): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>('/api/v1/auth/register', payload).pipe(
      tap((res) => {
        if (res.status === 'authenticated') {
          this._user.set(res.user);
          this._initialized.set(true);
        }
      }),
    );
  }

  requestEmailVerificationOtp(email: string): Observable<OtpSentResponse> {
    const payload: OtpRequestPayload = { email, purpose: 'verify_email' };
    return this.http.post<OtpSentResponse>('/api/v1/auth/otp/request', payload);
  }

  verifyEmailOtp(email: string, code: string): Observable<AuthSuccessResponse> {
    const payload: OtpVerifyPayload = { email, code, purpose: 'verify_email' };
    return this.http.post<AuthSuccessResponse>('/api/v1/auth/otp/verify', payload).pipe(
      tap((res) => {
        this._user.set(res.user);
        this._initialized.set(true);
      }),
    );
  }

  verifyExternalToken(
    provider: string,
    idToken: string,
    organizationName?: string,
  ): Observable<AuthSuccessResponse> {
    return this.http
      .post<AuthSuccessResponse>(`/api/v1/auth/external/${encodeURIComponent(provider)}/verify`, {
        idToken,
        organizationName: organizationName || null,
      })
      .pipe(
        tap((res) => {
          this._user.set(res.user);
          this._initialized.set(true);
        }),
      );
  }

  refreshSession(): Observable<AuthSuccessResponse> {
    return this.http.post<AuthSuccessResponse>('/api/v1/auth/refresh', {}).pipe(
      tap((res) => {
        this._user.set(res.user);
        this._initialized.set(true);
      }),
    );
  }

  listSessions(): Observable<SessionItem[]> {
    return this.http.get<SessionItem[]>('/api/v1/auth/sessions');
  }

  revokeSession(sessionId: string): Observable<{ detail: string }> {
    return this.http.delete<{ detail: string }>(
      `/api/v1/auth/sessions/${encodeURIComponent(sessionId)}`,
    );
  }

  logout(): Observable<{ detail: string }> {
    return this.http.post<{ detail: string }>('/api/v1/auth/logout', {}).pipe(
      tap(() => this.clearLocalSession()),
    );
  }

  logoutAll(): Observable<{ detail: string }> {
    return this.http.post<{ detail: string }>('/api/v1/auth/logout-all', {}).pipe(
      tap(() => this.clearLocalSession()),
    );
  }

  clearLocalSession(): void {
    this._user.set(null);
    this._initialized.set(true);
  }

  getSsoAuthorizeUrl(providerKey: string, redirectAfter = '/dashboard'): string {
    const params = new URLSearchParams({
      redirect_after: redirectAfter,
    });
    return `/api/v1/auth/sso/${encodeURIComponent(providerKey)}/authorize?${params.toString()}`;
  }
}
