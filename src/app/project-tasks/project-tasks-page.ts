import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  ProjectTask,
  ProjectTaskCreateRequest,
  ProjectTaskFilters,
  ProjectTaskService,
  ProjectTaskStatus,
} from '../project-task.service';
import { WorkRequest, WorkRequestService } from '../work-request.service';

type ProjectTaskForm = ProjectTaskCreateRequest;

@Component({
  selector: 'app-project-tasks-page',
  imports: [FormsModule],
  templateUrl: './project-tasks-page.html',
  styleUrl: './project-tasks-page.scss',
})
export class ProjectTasksPage {
  protected readonly workRequests = signal<WorkRequest[]>([]);
  protected readonly projectTasks = signal<ProjectTask[]>([]);
  protected readonly selectedProjectTask = signal<ProjectTask | null>(null);
  protected readonly filters = signal<ProjectTaskFilters>({
    status: '',
    assignee: '',
    workRequestId: '',
  });
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = signal<ProjectTaskForm>({
    workRequestId: '',
    title: '',
    description: '',
    status: 'TODO',
    assignee: '',
    dueDate: '',
  });

  protected readonly statusColumns: ProjectTaskStatus[] = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE'];

  protected readonly selectedTitle = computed(
    () => this.selectedProjectTask()?.title ?? 'New task',
  );
  protected readonly submitLabel = computed(() => {
    if (this.isSaving()) {
      return this.selectedProjectTask() ? 'Updating...' : 'Creating...';
    }

    return this.selectedProjectTask() ? 'Update task' : 'Create task';
  });

  private readonly projectTaskService = inject(ProjectTaskService);
  private readonly workRequestService = inject(WorkRequestService);

  constructor() {
    this.refreshData();
  }

  protected refreshData(): void {
    this.loadWorkRequests();
    this.loadProjectTasks();
  }

  protected loadProjectTasks(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.projectTaskService.findAll(this.normalizedFilters()).subscribe({
      next: (projectTasks) => {
        this.projectTasks.set(projectTasks);
        this.isLoading.set(false);

        const selected = this.selectedProjectTask();
        if (selected) {
          this.selectedProjectTask.set(
            projectTasks.find((projectTask) => projectTask.id === selected.id) ?? selected,
          );
        }
      },
      error: () => {
        this.error.set('Tasks could not be loaded.');
        this.isLoading.set(false);
      },
    });
  }

  protected loadWorkRequests(): void {
    this.workRequestService.findAll().subscribe({
      next: (workRequests) => {
        this.workRequests.set(workRequests);

        if (!this.form().workRequestId && workRequests.length > 0) {
          this.updateField('workRequestId', workRequests[0].id);
        }
      },
      error: () => this.error.set('Work requests could not be loaded.'),
    });
  }

  protected startCreate(): void {
    this.selectedProjectTask.set(null);
    this.form.set({
      workRequestId: this.workRequests()[0]?.id ?? '',
      title: '',
      description: '',
      status: 'TODO',
      assignee: '',
      dueDate: '',
    });
  }

  protected selectProjectTask(projectTask: ProjectTask): void {
    this.selectedProjectTask.set(projectTask);
    this.form.set({
      workRequestId: projectTask.workRequestId,
      title: projectTask.title,
      description: projectTask.description ?? '',
      status: projectTask.status,
      assignee: projectTask.assignee ?? '',
      dueDate: projectTask.dueDate ?? '',
    });
  }

  protected saveProjectTask(): void {
    const request = this.normalizedRequest();
    const validationError = this.validateRequest(request);

    if (validationError) {
      this.error.set(validationError);
      return;
    }

    this.isSaving.set(true);
    this.error.set(null);

    const selected = this.selectedProjectTask();
    const save = selected
      ? this.projectTaskService.update(selected.id, request)
      : this.projectTaskService.create(request);

    save.subscribe({
      next: (projectTask) => {
        this.isSaving.set(false);
        this.selectedProjectTask.set(projectTask);
        this.form.set({
          workRequestId: projectTask.workRequestId,
          title: projectTask.title,
          description: projectTask.description ?? '',
          status: projectTask.status,
          assignee: projectTask.assignee ?? '',
          dueDate: projectTask.dueDate ?? '',
        });
        this.keepActiveFiltersAligned(projectTask);
        this.loadProjectTasks();
      },
      error: () => {
        this.error.set('Task could not be saved.');
        this.isSaving.set(false);
      },
    });
  }

  protected updateSelectedStatus(status: ProjectTaskStatus): void {
    const selected = this.selectedProjectTask();

    if (!selected) {
      return;
    }

    this.isSaving.set(true);
    this.error.set(null);

    this.projectTaskService.updateStatus(selected.id, status).subscribe({
      next: (projectTask) => {
        this.isSaving.set(false);
        this.selectedProjectTask.set(projectTask);
        this.updateField('status', projectTask.status);
        this.keepActiveFiltersAligned(projectTask);
        this.loadProjectTasks();
      },
      error: () => {
        this.error.set('Task status could not be updated.');
        this.isSaving.set(false);
      },
    });
  }

  protected deleteSelectedProjectTask(): void {
    const selected = this.selectedProjectTask();

    if (!selected) {
      return;
    }

    const confirmed = window.confirm(`Delete ${selected.title}? This cannot be undone.`);

    if (!confirmed) {
      return;
    }

    this.isSaving.set(true);
    this.error.set(null);

    this.projectTaskService.delete(selected.id).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.startCreate();
        this.loadProjectTasks();
      },
      error: () => {
        this.error.set('Task could not be deleted.');
        this.isSaving.set(false);
      },
    });
  }

  protected updateField<K extends keyof ProjectTaskForm>(field: K, value: ProjectTaskForm[K]): void {
    this.form.update((form) => ({
      ...form,
      [field]: value,
    }));
  }

  protected updateDueDate(value: string): void {
    const digits = value.replace(/\D/g, '').slice(0, 8);
    let formatted = digits;

    if (digits.length > 4) {
      formatted = `${digits.slice(0, 4)}-${digits.slice(4)}`;
    }

    if (digits.length > 6) {
      formatted = `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
    }

    this.updateField('dueDate', formatted);
  }

  protected updateFilter<K extends keyof ProjectTaskFilters>(field: K, value: ProjectTaskFilters[K]): void {
    this.filters.update((filters) => ({
      ...filters,
      [field]: value,
    }));
  }

  protected resetFilters(): void {
    this.filters.set({
      status: '',
      assignee: '',
      workRequestId: '',
    });
    this.loadProjectTasks();
  }

  protected tasksByStatus(status: ProjectTaskStatus): ProjectTask[] {
    return this.projectTasks().filter((projectTask) => projectTask.status === status);
  }

  protected statusLabel(status: ProjectTaskStatus): string {
    const labels: Record<ProjectTaskStatus, string> = {
      TODO: 'To do',
      IN_PROGRESS: 'In progress',
      BLOCKED: 'Blocked',
      DONE: 'Done',
    };

    return labels[status];
  }

  private normalizedRequest(): ProjectTaskForm {
    const form = this.form();

    return {
      workRequestId: form.workRequestId,
      title: form.title.trim(),
      description: this.emptyToNull(form.description),
      status: form.status,
      assignee: this.emptyToNull(form.assignee),
      dueDate: this.emptyToNull(form.dueDate),
    };
  }

  private normalizedFilters(): ProjectTaskFilters {
    const filters = this.filters();

    return {
      status: filters.status || undefined,
      assignee: filters.assignee?.trim() || undefined,
      workRequestId: filters.workRequestId || undefined,
    };
  }

  private validateRequest(request: ProjectTaskForm): string | null {
    if (!request.workRequestId) {
      return 'Work request is required.';
    }

    if (!request.title) {
      return 'Task title is required.';
    }

    if (request.dueDate && !this.isValidDueDate(request.dueDate)) {
      return 'Due date must use YYYY-MM-DD with a valid 4-digit year.';
    }

    return null;
  }

  private keepActiveFiltersAligned(projectTask: ProjectTask): void {
    this.filters.update((filters) => ({
      status: filters.status && filters.status !== projectTask.status ? projectTask.status : filters.status,
      assignee:
        filters.assignee && filters.assignee !== projectTask.assignee
          ? projectTask.assignee ?? ''
          : filters.assignee,
      workRequestId:
        filters.workRequestId && filters.workRequestId !== projectTask.workRequestId
          ? projectTask.workRequestId
          : filters.workRequestId,
    }));
  }

  private isValidDueDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }

  private emptyToNull(value: string | null): string | null {
    const trimmed = value?.trim() ?? '';
    return trimmed.length > 0 ? trimmed : null;
  }
}
