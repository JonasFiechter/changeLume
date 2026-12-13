import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { catchError, firstValueFrom, Observable, of, tap } from 'rxjs';
import {
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  RegisterResponse,
  SessionItem,
  UserProfile,
} from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly _user = signal<UserProfile | null>(null);
  private readonly _initialized = signal(false);

  private bootstrapPromise: Promise<UserProfile | null> | null = null;

  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);
  readonly isInitialized = this._initialized.asReadonly();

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

}
