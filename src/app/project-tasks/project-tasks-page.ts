import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { AuthState } from '../auth/auth-state.service';
import { Comment, CommentService } from '../comment.service';
import { ConfirmationDialog } from '../shared/confirmation-dialog/confirmation-dialog';
import {
  ProjectTask,
  ProjectTaskCreateRequest,
  ProjectTaskFilters,
  ProjectTaskService,
  ProjectTaskStatus,
} from '../project-task.service';
import { WorkRequest, WorkRequestService } from '../work-request.service';

type ProjectTaskForm = ProjectTaskCreateRequest;
type CommentForm = {
  body: string;
};

@Component({
  selector: 'app-project-tasks-page',
  imports: [FormsModule, ConfirmationDialog],
  templateUrl: './project-tasks-page.html',
  styleUrl: './project-tasks-page.scss',
})
export class ProjectTasksPage {
  protected readonly authState = inject(AuthState);
  protected readonly workRequests = signal<WorkRequest[]>([]);
  protected readonly projectTasks = signal<ProjectTask[]>([]);
  protected readonly taskComments = signal<Comment[]>([]);
  protected readonly selectedProjectTask = signal<ProjectTask | null>(null);
  protected readonly filters = signal<ProjectTaskFilters>({
    status: '',
    assignee: '',
    workRequestId: '',
  });
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly isLoadingComments = signal(false);
  protected readonly isSavingComment = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly formError = signal<string | null>(null);
  protected readonly commentError = signal<string | null>(null);
  protected readonly isDeleteConfirmationOpen = signal(false);

  protected readonly form = signal<ProjectTaskForm>({
    workRequestId: '',
    title: '',
    description: '',
    status: 'TODO',
    assignee: '',
    dueDate: '',
  });
  protected readonly commentForm = signal<CommentForm>({
    body: '',
  });

  protected readonly statusColumns: ProjectTaskStatus[] = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE'];

  protected readonly selectedTitle = computed(
    () => this.selectedProjectTask()?.title ?? 'New task',
  );
  protected readonly deleteConfirmationMessage = computed(
    () => `Delete “${this.selectedProjectTask()?.title ?? 'this task'}”? This action cannot be undone.`,
  );
  protected readonly submitLabel = computed(() => {
    if (this.isSaving()) {
      return this.selectedProjectTask() ? 'Updating...' : 'Creating...';
    }

    return this.selectedProjectTask() ? 'Update task' : 'Create task';
  });

  private readonly commentService = inject(CommentService);
  private readonly projectTaskService = inject(ProjectTaskService);
  private readonly workRequestService = inject(WorkRequestService);

  constructor() {
    this.refreshData();
  }

  protected refreshData(): void {
    this.loadWorkRequests();
    this.loadProjectTasks();

    const selected = this.selectedProjectTask();
    if (selected) {
      this.loadTaskComments(selected.id);
    }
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
        } else if (!this.authState.canManage() && projectTasks.length > 0) {
          this.selectProjectTask(projectTasks[0]);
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
    this.formError.set(null);
    this.commentError.set(null);
    this.selectedProjectTask.set(null);
    this.taskComments.set([]);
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
    this.formError.set(null);
    this.commentError.set(null);
    this.selectedProjectTask.set(projectTask);
    this.loadTaskComments(projectTask.id);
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
      this.formError.set(validationError);
      return;
    }

    this.isSaving.set(true);
    this.formError.set(null);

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
        this.loadTaskComments(projectTask.id);
      },
      error: () => {
        this.formError.set('Task could not be saved.');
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
    this.formError.set(null);

    this.projectTaskService.updateStatus(selected.id, status).subscribe({
      next: (projectTask) => {
        this.isSaving.set(false);
        this.selectedProjectTask.set(projectTask);
        this.updateField('status', projectTask.status);
        this.keepActiveFiltersAligned(projectTask);
        this.loadProjectTasks();
        this.loadTaskComments(projectTask.id);
      },
      error: () => {
        this.formError.set('Task status could not be updated.');
        this.isSaving.set(false);
      },
    });
  }

  protected requestProjectTaskDeletion(): void {
    if (this.selectedProjectTask()) {
      this.isDeleteConfirmationOpen.set(true);
    }
  }

  protected cancelProjectTaskDeletion(): void {
    this.isDeleteConfirmationOpen.set(false);
  }

  protected deleteSelectedProjectTask(): void {
    const selected = this.selectedProjectTask();

    if (!selected) {
      this.isDeleteConfirmationOpen.set(false);
      return;
    }

    this.isDeleteConfirmationOpen.set(false);
    this.isSaving.set(true);
    this.formError.set(null);

    this.projectTaskService.delete(selected.id).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.startCreate();
        this.loadProjectTasks();
      },
      error: () => {
        this.formError.set('Task could not be deleted.');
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

  protected updateCommentField<K extends keyof CommentForm>(field: K, value: CommentForm[K]): void {
    this.commentForm.update((form) => ({
      ...form,
      [field]: value,
    }));
  }

  protected addComment(): void {
    const selected = this.selectedProjectTask();
    const body = this.commentForm().body.trim();

    if (!selected) {
      return;
    }

    if (!body) {
      this.commentError.set('Comment body is required.');
      return;
    }

    this.isSavingComment.set(true);
    this.commentError.set(null);

    this.commentService.create({
      workRequestId: null,
      projectTaskId: selected.id,
      body,
    }).subscribe({
      next: () => {
        this.isSavingComment.set(false);
        this.commentForm.set({
          body: '',
        });
        this.loadTaskComments(selected.id);
      },
      error: () => {
        this.commentError.set('Comment could not be saved.');
        this.isSavingComment.set(false);
      },
    });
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

  protected formatDateTime(value: string): string {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));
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

  private loadTaskComments(projectTaskId: string): void {
    this.isLoadingComments.set(true);
    this.commentError.set(null);

    this.commentService.findAll({ projectTaskId }).subscribe({
      next: (comments) => {
        this.taskComments.set(comments);
        this.isLoadingComments.set(false);
      },
      error: () => {
        this.commentError.set('Task comments could not be loaded.');
        this.isLoadingComments.set(false);
      },
    });
  }
}
