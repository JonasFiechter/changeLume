import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthPage } from './auth-page';

describe('AuthPage', () => {
  let fixture: ComponentFixture<AuthPage>;
  let component: AuthPage;
  let http: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuthPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(AuthPage);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('signs in and navigates to the overview', () => {
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    component.loginForm.setValue({ email: 'alice@example.com', password: 'secret' });

    component.submitLogin();

    const request = http.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    request.flush({
      status: 'authenticated',
      user: {
        id: 'user-1',
        email: 'alice@example.com',
        fullName: 'Alice',
        isVerified: true,
        linkedProviders: [],
        organization: null,
        authMethods: ['pwd'],
      },
    });

    expect(navigate).toHaveBeenCalledWith('/overview');
  });

  it('shows a useful message when login fails', () => {
    component.loginForm.setValue({ email: 'alice@example.com', password: 'bad' });
    component.submitLogin();

    http.expectOne('/api/auth/login').flush(
      { detail: 'Invalid credentials.' },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(component.errorMessage()).toBe('Unable to sign in. Check your credentials.');
  });
});
