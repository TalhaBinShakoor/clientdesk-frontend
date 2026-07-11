import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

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

  private readonly statusService = inject(StatusService);

  constructor() {
    this.statusService.getStatus().subscribe({
      next: (status) => this.status.set(status),
      error: () => this.error.set('Backend is not reachable'),
    });
  }
}
