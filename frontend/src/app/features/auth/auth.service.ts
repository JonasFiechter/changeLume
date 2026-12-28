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

  private bootstrapPromise: Promise<UserProfile | null> | null = null;

  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);

  async bootstrapSession(force = false): Promise<UserProfile | null> {

    if (this.bootstrapPromise && !force) {
      return this.bootstrapPromise;
    }

    this.bootstrapPromise = firstValueFrom(
      this.http.get<UserProfile>('/api/auth/me').pipe(
        tap((profile) => {
          this._user.set(profile);
        }),
        catchError(() => {
          this._user.set(null);
          return of(null);
        }),
      ),
    ).finally(() => {
      this.bootstrapPromise = null;
    });

    return this.bootstrapPromise;
  }

  login(payload: LoginPayload): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', payload).pipe(
      tap((res) => {
        if (res.status === 'authenticated') {
          this._user.set(res.user);
        }
      }),
    );
  }

  register(payload: RegisterPayload): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>('/api/auth/register', payload).pipe(
      tap((res) => {
        if (res.status === 'authenticated') {
          this._user.set(res.user);
        }
      }),
    );
  }

  listSessions(): Observable<SessionItem[]> {
    return this.http.get<SessionItem[]>('/api/auth/sessions');
  }

  revokeSession(sessionId: string): Observable<{ detail: string }> {
    return this.http.delete<{ detail: string }>(
      `/api/auth/sessions/${encodeURIComponent(sessionId)}`,
    );
  }

  logout(): Observable<{ detail: string }> {
    return this.http.post<{ detail: string }>('/api/auth/logout', {}).pipe(
      tap(() => this.clearLocalSession()),
    );
  }

  logoutAll(): Observable<{ detail: string }> {
    return this.http.post<{ detail: string }>('/api/auth/logout-all', {}).pipe(
      tap(() => this.clearLocalSession()),
    );
  }

  clearLocalSession(): void {
    this._user.set(null);
  }
}
