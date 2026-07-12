import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { Client, ClientService } from '../client.service';
import { ProjectTask, ProjectTaskService } from '../project-task.service';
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
  protected readonly projectTasks = signal<ProjectTask[]>([]);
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

  protected readonly overdueTasks = computed(() => {
    const today = this.todayIsoDate();

    return this.projectTasks().filter(
      (projectTask) =>
        projectTask.status !== 'DONE' &&
        projectTask.dueDate !== null &&
        projectTask.dueDate < today,
    );
  });

  protected readonly openRequestPreview = computed(() => this.openRequests().slice(0, 5));

  private readonly clientService = inject(ClientService);
  private readonly projectTaskService = inject(ProjectTaskService);
  private readonly workRequestService = inject(WorkRequestService);

  constructor() {
    this.loadDashboard();
  }

  protected loadDashboard(): void {
    this.isLoading.set(true);
    this.error.set(null);

    forkJoin({
      clients: this.clientService.findAll(),
      projectTasks: this.projectTaskService.findAll(),
      workRequests: this.workRequestService.findAll(),
    }).subscribe({
      next: ({ clients, projectTasks, workRequests }) => {
        this.clients.set(clients);
        this.projectTasks.set(projectTasks);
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

  private todayIsoDate(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}
