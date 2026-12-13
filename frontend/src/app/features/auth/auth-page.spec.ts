import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthPage } from './auth-page';

describe('AuthPage', () => {
  let fixture: ComponentFixture<AuthPage>;
  let component: AuthPage;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuthPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(AuthPage);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture.detectChanges();

    const csrfReq = httpMock.expectOne('/api/v1/auth/csrf');
    csrfReq.flush({ csrfToken: 'csrf-test-token' });

    const providersReq = httpMock.expectOne('/api/v1/auth/providers');
    providersReq.flush({
      passwordLogin: true,
      selfRegistration: true,
      ssoProviders: [
        { key: 'keycloak', displayName: 'Enterprise OIDC / Keycloak', type: 'oidc' },
        { key: 'google', displayName: 'Google', type: 'oidc' },
        { key: 'gitlab', displayName: 'GitLab', type: 'oidc' },
        { key: 'github', displayName: 'GitHub', type: 'github' },
        { key: 'entra', displayName: 'Microsoft', type: 'oidc' },
      ],
      externalProviders: [{ key: 'firebase', displayName: 'Firebase Auth' }],
    });
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('shows OIDC and external auth options on both Sign In and Create Account views without an OTP login tab', () => {
    const loginText = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(loginText).toContain('Sign In');
    expect(loginText).toContain('Create Account');
    expect(loginText).not.toContain('Use one-time email code');
    expect(loginText).toContain('Enterprise OIDC / Keycloak');
    expect(loginText).toContain('Google');
    expect(loginText).toContain('GitLab');
    expect(loginText).toContain('Firebase Auth');

    component.switchMode('register');
    fixture.detectChanges();

    const registerText = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(registerText).toContain('Or register with OIDC / External Auth');
    expect(registerText).toContain('Enterprise OIDC / Keycloak');
    expect(registerText).toContain('Google');
    expect(registerText).toContain('GitLab');
    expect(registerText).toContain('GitHub');
    expect(registerText).toContain('Microsoft');
    expect(registerText).toContain('Firebase Auth');
  });

  it('transitions to email verification OTP after registration and verifies email via OTP', () => {
    const navSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    component.switchMode('register');
    component.registerForm.setValue({
      fullName: 'Alice Chen',
      organizationName: 'Acme Ops',
      email: 'alice@acme.io',
      password: 'StrongPassword123!',
    });
    component.submitRegister();

    const regReq = httpMock.expectOne('/api/v1/auth/register');
    regReq.flush({
      status: 'verification_required',
      email: 'alice@acme.io',
      maskedEmail: 'al***@acme.io',
      expiresInSeconds: 600,
    });
    fixture.detectChanges();

    expect(component.mode()).toBe('verify-email');
    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Verify your email');
    expect(text).toContain('al***@acme.io');

    component.verifyEmailForm.setValue({ code: '123456' });
    component.submitEmailVerification();

    const otpVerifyReq = httpMock.expectOne('/api/v1/auth/otp/verify');
    expect(otpVerifyReq.request.body).toEqual({
      email: 'alice@acme.io',
      code: '123456',
      purpose: 'verify_email',
    });
    otpVerifyReq.flush({
      status: 'authenticated',
      csrfToken: 'csrf-test-token',
      user: {
        id: 'u1',
        email: 'alice@acme.io',
        fullName: 'Alice Chen',
        isVerified: true,
        linkedProviders: [],
        organization: {
          id: 'o1',
          name: 'Acme Ops',
          slug: 'acme-ops',
          role: 'owner',
          ssoEnforced: false,
        },
        authMethods: ['otp'],
      },
    });

    expect(navSpy).toHaveBeenCalledWith('/dashboard');
  });

  it('transitions to email verification when login requires email verification', () => {
    component.loginForm.setValue({
      email: 'alice@acme.io',
      password: 'StrongPassword123!',
    });
    component.submitLogin();

    const loginReq = httpMock.expectOne('/api/v1/auth/login');
    loginReq.flush({
      status: 'verification_required',
      email: 'alice@acme.io',
      maskedEmail: 'al***@acme.io',
      expiresInSeconds: 600,
    });
    fixture.detectChanges();

    expect(component.mode()).toBe('verify-email');
  });
});
