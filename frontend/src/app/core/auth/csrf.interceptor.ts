import { isPlatformBrowser } from '@angular/common';
import { HttpBackend, HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
import { map, switchMap } from 'rxjs';

export const CSRF_COOKIE_NAME = 'changelume_csrf';
export const CSRF_HEADER_NAME = 'X-CSRF-Token';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function readCookie(name: string): string | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export const csrfInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api')) {
    return next(req);
  }

  const platformId = inject(PLATFORM_ID);
  const httpBackend = inject(HttpBackend);

  const credentialedReq = req.clone({ withCredentials: true });

  if (!isPlatformBrowser(platformId) || !MUTATING_METHODS.has(req.method.toUpperCase())) {
    return next(credentialedReq);
  }

  const existingToken = readCookie(CSRF_COOKIE_NAME);
  if (existingToken) {
    return next(
      credentialedReq.clone({
        setHeaders: { [CSRF_HEADER_NAME]: existingToken },
      }),
    );
  }

  const rawHttp = new HttpClient(httpBackend);
  return rawHttp
    .get<{ csrfToken: string }>('/api/v1/auth/csrf', { withCredentials: true })
    .pipe(
      map((res) => res.csrfToken || readCookie(CSRF_COOKIE_NAME) || ''),
      switchMap((token) =>
        next(
          credentialedReq.clone({
            setHeaders: token ? { [CSRF_HEADER_NAME]: token } : {},
          }),
        ),
      ),
    );
};
