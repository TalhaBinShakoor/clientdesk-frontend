import { Component, effect, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthState } from './auth/auth-state.service';
import { AuthService } from './auth/auth.service';
import { BackendStatus, StatusService } from './status.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('ClientDesk');
  protected readonly status = signal<BackendStatus | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly isLoggingOut = signal(false);
  protected readonly authState = inject(AuthState);

  private readonly statusService = inject(StatusService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  constructor() {
    effect(() => {
      if (!this.authState.isAuthenticated() && this.router.url !== '/login') {
        void this.router.navigate(['/login']);
      }
    });

    this.statusService.getStatus().subscribe({
      next: (status) => this.status.set(status),
      error: () => this.error.set('Backend is not reachable'),
    });
  }

  protected logout(): void {
    this.isLoggingOut.set(true);
    this.authService.logout().subscribe({
      next: () => this.finishLogout(),
      error: () => this.finishLogout(),
    });
  }

  private finishLogout(): void {
    this.authState.clear();
    this.isLoggingOut.set(false);
    void this.router.navigate(['/login']);
  }
}
