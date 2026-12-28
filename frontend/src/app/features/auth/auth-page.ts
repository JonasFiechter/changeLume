import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from './auth.service';

export type AuthViewMode = 'login' | 'register';

@Component({
  selector: 'app-auth-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './auth-page.html',
  styleUrl: './auth-page.scss',
})
export class AuthPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly mode = signal<AuthViewMode>('login');
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly showPassword = signal(false);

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

  ngOnInit(): void {
    if (this.route.snapshot.data['initialMode'] === 'register') {
      this.mode.set('register');
    }
  }

  switchMode(mode: AuthViewMode): void {
    this.errorMessage.set(null);
    this.mode.set(mode);
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  submitLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.authService.login(this.loginForm.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);

        const rawNext = this.route.snapshot.queryParamMap.get('next');
        const nextUrl =
          rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//')
            ? rawNext
            : '/overview';
            
        this.router.navigateByUrl(nextUrl).then((navigated) => {
          console.log('Navigation succeeded?', navigated);
        }).catch((err) => {
          console.error('Navigation error:', err);
        });
      },
      error: () => {
        this.loading.set(false);
        this.errorMessage.set('Unable to sign in. Check your credentials.');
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
    this.authService.register(this.registerForm.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigateByUrl('/auth/login');
      },
      error: (error: unknown) => this.showError(error, 'Unable to create workspace account.'),
    });
  }

  private showError(error: unknown, fallback: string): void {
    this.loading.set(false);
    if (error && typeof error === 'object' && 'error' in error) {
      const detail = (error as { error?: { detail?: string } }).error?.detail;
      if (detail) {
        this.errorMessage.set(detail);
        return;
      }
    }
    this.errorMessage.set(fallback);
  }
}
