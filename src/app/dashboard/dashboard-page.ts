import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { Client, ClientService } from '../client.service';
import {
  WorkRequest,
  WorkRequestPriority,
  WorkRequestService,
} from '../work-request.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage {
  protected readonly clients = signal<Client[]>([]);
  protected readonly workRequests = signal<WorkRequest[]>([]);
  protected readonly isLoading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly activeClients = computed(
    () => this.clients().filter((client) => client.status === 'ACTIVE').length,
  );

  protected readonly openRequests = computed(() =>
    this.workRequests().filter(
      (request) => request.status !== 'RESOLVED' && request.status !== 'CLOSED',
    ),
  );

  protected readonly urgentRequests = computed(
    () => this.openRequests().filter((request) => request.priority === 'URGENT').length,
  );

  protected readonly openRequestPreview = computed(() => this.openRequests().slice(0, 5));

  private readonly clientService = inject(ClientService);
  private readonly workRequestService = inject(WorkRequestService);

  constructor() {
    this.loadDashboard();
  }

  protected loadDashboard(): void {
    this.isLoading.set(true);
    this.error.set(null);

    forkJoin({
      clients: this.clientService.findAll(),
      workRequests: this.workRequestService.findAll(),
    }).subscribe({
      next: ({ clients, workRequests }) => {
        this.clients.set(clients);
        this.workRequests.set(workRequests);
        this.isLoading.set(false);
      },
      error: () => {
        this.error.set('Dashboard data could not be loaded.');
        this.isLoading.set(false);
      },
    });
  }

  protected priorityLabel(priority: WorkRequestPriority): string {
    const labels: Record<WorkRequestPriority, string> = {
      LOW: 'Low',
      MEDIUM: 'Medium',
      HIGH: 'High',
      URGENT: 'Urgent',
    };

    return labels[priority];
  }
}
