import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, csrfInterceptor } from './csrf.interceptor';

describe('csrfInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    document.cookie = `${CSRF_COOKIE_NAME}=; Max-Age=0; path=/`;
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([csrfInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    document.cookie = `${CSRF_COOKIE_NAME}=; Max-Age=0; path=/`;
  });

  it('attaches withCredentials and X-CSRF-Token when CSRF cookie exists', () => {
    document.cookie = `${CSRF_COOKIE_NAME}=test-csrf-123; path=/`;

    http.post('/api/v1/auth/logout', {}).subscribe();

    const req = httpMock.expectOne('/api/v1/auth/logout');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.headers.get(CSRF_HEADER_NAME)).toBe('test-csrf-123');
    req.flush({ detail: 'ok' });
  });

  it('bootstraps CSRF token before mutating request when cookie is absent', () => {
    http.post('/api/v1/auth/login', { email: 'a@b.com', password: 'pw' }).subscribe();

    const csrfReq = httpMock.expectOne('/api/v1/auth/csrf');
    expect(csrfReq.request.method).toBe('GET');
    expect(csrfReq.request.withCredentials).toBe(true);
    csrfReq.flush({ csrfToken: 'bootstrapped-token-456' });

    const loginReq = httpMock.expectOne('/api/v1/auth/login');
    expect(loginReq.request.withCredentials).toBe(true);
    expect(loginReq.request.headers.get(CSRF_HEADER_NAME)).toBe('bootstrapped-token-456');
    loginReq.flush({ status: 'authenticated' });
  });
});
