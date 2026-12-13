import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthProvidersConfig } from './auth.models';
import { AuthService, DEFAULT_PROVIDERS_CONFIG } from './auth.service';

export type AuthViewMode = 'login' | 'register' | 'verify-email';

@Component({
  selector: 'app-auth-page',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './auth-page.html',
  styleUrl: './auth-page.scss',
})
export class AuthPage implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);

  readonly mode = signal<AuthViewMode>('login');
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly infoMessage = signal<string | null>(null);
  readonly showPassword = signal(false);
  readonly showFirebasePanel = signal(false);

  readonly providers = signal<AuthProvidersConfig>(DEFAULT_PROVIDERS_CONFIG);

  // Email verification OTP state
  readonly verificationEmail = signal('');
  readonly maskedEmail = signal('');
  readonly resendCooldown = signal(0);

  private cooldownTimer: ReturnType<typeof setInterval> | null = null;
  private redirectTarget = '/dashboard';

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  readonly registerForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    organizationName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  readonly verifyEmailForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  readonly firebaseForm = this.fb.nonNullable.group({
    idToken: ['', [Validators.required, Validators.minLength(10)]],
    organizationName: [''],
  });

  readonly passwordStrength = computed(() => {
    const val = this.registerForm.controls.password.value || '';
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
    if (/\d/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    return score;
  });

  readonly primaryOidcProviders = computed(() =>
    this.providers().ssoProviders.filter((p) => p.key === 'keycloak' || p.key === 'okta' || p.key === 'custom'),
  );

  readonly socialOidcProviders = computed(() =>
    this.providers().ssoProviders.filter((p) => p.key !== 'keycloak' && p.key !== 'okta' && p.key !== 'custom'),
  );

  ngOnInit(): void {
    const initialMode = this.route.snapshot.data['initialMode'] as AuthViewMode | undefined;
    if (initialMode === 'register') {
      this.mode.set('register');
    }

    const redirectParam = this.route.snapshot.queryParamMap.get('redirect');
    if (redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')) {
      this.redirectTarget = redirectParam;
    }

    if (isPlatformBrowser(this.platformId)) {
      this.authService.ensureCsrfToken().subscribe({ error: () => undefined });
      this.authService.loadProviders().subscribe({
        next: (cfg) => this.providers.set(cfg),
        error: () => undefined,
      });
    }
  }

  ngOnDestroy(): void {
    this.clearCooldownTimer();
  }

  switchMode(nextMode: AuthViewMode): void {
    this.errorMessage.set(null);
    this.infoMessage.set(null);
    this.showFirebasePanel.set(false);
    this.mode.set(nextMode);
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  submitLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.infoMessage.set(null);

    const { email, password } = this.loginForm.getRawValue();
    this.authService.login({ email, password }).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.status === 'verification_required') {
          this.enterEmailVerification(res.email, res.maskedEmail);
          return;
        }
        void this.router.navigateByUrl(this.redirectTarget);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(this.extractError(err, 'Unable to sign in. Check your credentials.'));
      },
    });
  }

  submitRegister(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.infoMessage.set(null);

    const payload = this.registerForm.getRawValue();
    this.authService.register(payload).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.status === 'verification_required') {
          this.enterEmailVerification(res.email, res.maskedEmail);
          return;
        }
        if (!res.user.isVerified) {
          this.enterEmailVerification(res.user.email, this.maskEmail(res.user.email), true);
          return;
        }
        void this.router.navigateByUrl(this.redirectTarget);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(this.extractError(err, 'Unable to create workspace account.'));
      },
    });
  }

  submitEmailVerification(): void {
    if (this.verifyEmailForm.invalid) {
      this.verifyEmailForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    const code = this.verifyEmailForm.controls.code.value.trim();
    this.authService.verifyEmailOtp(this.verificationEmail(), code).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigateByUrl(this.redirectTarget);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(this.extractError(err, 'Invalid or expired verification code.'));
      },
    });
  }

  resendVerificationCode(): void {
    if (this.resendCooldown() > 0 || !this.verificationEmail()) {
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    this.authService.requestEmailVerificationOtp(this.verificationEmail()).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.maskedEmail.set(res.maskedEmail);
        this.startCooldown(res.resendCooldownSeconds);
        this.infoMessage.set(`A new verification code has been sent to ${res.maskedEmail}.`);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(this.extractError(err, 'Unable to resend verification code right now.'));
      },
    });
  }

  startOidcAuth(providerKey: string): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.navigateToExternalUrl(this.authService.getSsoAuthorizeUrl(providerKey, this.redirectTarget));
  }

  toggleExternalProvider(providerKey: string): void {
    if (providerKey === 'firebase') {
      this.errorMessage.set(null);
      this.showFirebasePanel.update((v) => !v);
    }
  }

  submitFirebaseToken(): void {
    if (this.firebaseForm.invalid) {
      this.firebaseForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    const { idToken, organizationName } = this.firebaseForm.getRawValue();
    this.authService.verifyExternalToken('firebase', idToken, organizationName).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigateByUrl(this.redirectTarget);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(this.extractError(err, 'External authentication verification failed.'));
      },
    });
  }

  protected navigateToExternalUrl(url: string): void {
    window.location.href = url;
  }

  private enterEmailVerification(email: string, masked: string, triggerOtpRequest = false): void {
    const normalized = email.trim().toLowerCase();
    this.verificationEmail.set(normalized);
    this.maskedEmail.set(masked || this.maskEmail(normalized));
    this.verifyEmailForm.reset();
    this.mode.set('verify-email');
    this.startCooldown(60);
    this.infoMessage.set(`Enter the 6-digit verification code sent to ${this.maskedEmail()}.`);

    if (triggerOtpRequest) {
      this.authService.requestEmailVerificationOtp(normalized).subscribe({
        next: (res) => {
          this.maskedEmail.set(res.maskedEmail);
          this.startCooldown(res.resendCooldownSeconds);
        },
        error: () => undefined,
      });
    }
  }

  private maskEmail(email: string): string {
    const [local, domain] = email.split('@');
    if (!domain) return '***';
    const visible = local.length > 2 ? local.slice(0, 2) : local.slice(0, 1);
    return `${visible}***@${domain}`;
  }

  private startCooldown(seconds: number): void {
    this.clearCooldownTimer();
    this.resendCooldown.set(seconds);
    this.cooldownTimer = setInterval(() => {
      const current = this.resendCooldown();
      if (current <= 1) {
        this.resendCooldown.set(0);
        this.clearCooldownTimer();
      } else {
        this.resendCooldown.set(current - 1);
      }
    }, 1000);
  }

  private clearCooldownTimer(): void {
    if (this.cooldownTimer) {
      clearInterval(this.cooldownTimer);
      this.cooldownTimer = null;
    }
  }

  private extractError(err: unknown, fallback: string): string {
    if (err && typeof err === 'object' && 'error' in err) {
      const payload = (err as { error?: { detail?: string } }).error;
      if (payload?.detail) {
        return payload.detail;
      }
    }
    return fallback;
  }
}
