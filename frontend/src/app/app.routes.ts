import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';
import { AuthPage } from './features/auth/auth-page';
import { DashboardPage } from './features/dashboard/dashboard-page';
import { LandingPage } from './features/landing/landing-page';

export const routes: Routes = [
  {
    path: '',
    component: LandingPage,
    title: 'changeLume',
  },
  {
    path: 'login',
    component: AuthPage,
    canActivate: [guestGuard],
    title: 'Sign in - changeLume',
  },
  {
    path: 'register',
    component: AuthPage,
    canActivate: [guestGuard],
    data: { initialMode: 'register' },
    title: 'Create account - changeLume',
  },
  {
    path: 'dashboard',
    component: DashboardPage,
    canActivate: [authGuard],
    title: 'Dashboard - changeLume',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
