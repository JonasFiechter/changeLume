import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../features/auth/auth.service';
import { SidebarButton } from './sidebar-button';

@Component({
  imports: [RouterLink, RouterOutlet, SidebarButton, RouterLinkActive],
  selector: 'app-layout',
  styleUrl: './layout.scss',
  templateUrl: './layout.html',
})
export class Layout {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  signOut(): void {
    this.authService.logout().subscribe({
      next: () => void this.router.navigate(['/login']),
      error: () => {
        this.authService.clearLocalSession();
        void this.router.navigate(['/login']);
      },
    });
  }

}
