import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SessionItem } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [CommonModule, RouterLink, DatePipe],
  templateUrl: './dashboard-page.html',
})
export class DashboardPage implements OnInit {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly sessions = signal<SessionItem[]>([]);
  readonly busy = signal(false);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadSessions();
  }

  loadSessions(): void {
    this.authService.listSessions().subscribe({
      next: (items) => this.sessions.set(items),
      error: () => undefined,
    });
  }

  revokeSession(sessionId: string, isCurrent: boolean): void {
    this.busy.set(true);
    this.authService.revokeSession(sessionId).subscribe({
      next: () => {
        this.busy.set(false);
        if (isCurrent) {
          this.authService.clearLocalSession();
          void this.router.navigate(['/login']);
        } else {
          this.loadSessions();
        }
      },
      error: () => {
        this.busy.set(false);
        this.errorMessage.set('Could not revoke session.');
      },
    });
  }

  signOut(): void {
    this.authService.logout().subscribe({
      next: () => void this.router.navigate(['/login']),
      error: () => {
        this.authService.clearLocalSession();
        void this.router.navigate(['/login']);
      },
    });
  }

  signOutAll(): void {
    this.authService.logoutAll().subscribe({
      next: () => void this.router.navigate(['/login']),
      error: () => {
        this.authService.clearLocalSession();
        void this.router.navigate(['/login']);
      },
    });
  }
}
