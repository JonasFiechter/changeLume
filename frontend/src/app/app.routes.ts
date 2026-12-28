import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';
import { AuthPage } from './features/auth/auth-page';
import { AccountDashboard } from './features/account-dashboard/account-dashboard';
import { LandingPage } from './features/landing/landing-page';
import { Layout } from './layout/layout';
import { Overview } from './features/overview/overview';

export const routes: Routes = [
  {
    path: '',
    component: LandingPage,
    title: 'changeLume',
  },

  // Public routes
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
  // Protected routes
  {
    path: '',
    component: Layout,
    canActivate:[authGuard],
    children: [
      {
        path: 'me/account',
        component: AccountDashboard,
        title: 'Account - changeLume',
      },
      // Future screens:
      { path: 'overview', component: Overview },
      // { path: 'dashboard', component: Dashboard },
      // { path: 'changes', component: ChangesList },
      // { path: 'changes/:id', component: ChangeDetails },
      // { path: 'work-orders', component: WorkOrderList },
      // { path: 'templates', component: TemplateList },
      // { path: 'history', component: ChangesHistory },
      // { path: 'organizations', component: OrganizationManagement },
      {
        path: '**',
        redirectTo: 'me/account',
      },
    ]
  },
];
