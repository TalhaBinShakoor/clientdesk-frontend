import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ActivityEvent, ActivityEventService, ActivityEventType } from '../activity-event.service';
import {
  AiAssistantService,
  AiAssistantSource,
  DraftClientReplyTone,
} from '../ai-assistant.service';
import { AuthState } from '../auth/auth-state.service';
import { Client, ClientService } from '../client.service';
import { Comment, CommentService } from '../comment.service';
import { RequestAttachment, RequestAttachmentService } from '../request-attachment.service';
import { ConfirmationDialog } from '../shared/confirmation-dialog/confirmation-dialog';
import {
  WorkRequest,
  WorkRequestCreateRequest,
  WorkRequestFilters,
  WorkRequestPriority,
  WorkRequestService,
  WorkRequestStatus,
} from '../work-request.service';

type WorkRequestForm = WorkRequestCreateRequest;
type CommentForm = {
  body: string;
};
type AttachmentForm = {
  file: File | null;
};

@Component({
  selector: 'app-work-requests-page',
  imports: [FormsModule, ConfirmationDialog],
  templateUrl: './work-requests-page.html',
  styleUrl: './work-requests-page.scss',
})
export class WorkRequestsPage {
  protected readonly authState = inject(AuthState);
  protected readonly clients = signal<Client[]>([]);
  protected readonly workRequests = signal<WorkRequest[]>([]);
  protected readonly requestComments = signal<Comment[]>([]);
  protected readonly requestAttachments = signal<RequestAttachment[]>([]);
  protected readonly activityEvents = signal<ActivityEvent[]>([]);
  protected readonly selectedWorkRequest = signal<WorkRequest | null>(null);
  protected readonly aiSummary = signal('');
  protected readonly aiSummarySource = signal<AiAssistantSource | null>(null);
  protected readonly aiDraft = signal('');
  protected readonly aiDraftSource = signal<AiAssistantSource | null>(null);
  protected readonly aiTone = signal<DraftClientReplyTone>('professional');
  protected readonly aiCopyMessage = signal('');
  protected readonly filters = signal<WorkRequestFilters>({
    status: '',
    priority: '',
    clientId: '',
  });
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly isLoadingCollaboration = signal(false);
  protected readonly isLoadingAttachments = signal(false);
  protected readonly isSavingComment = signal(false);
  protected readonly isUploadingAttachment = signal(false);
  protected readonly isGeneratingSummary = signal(false);
  protected readonly isDraftingReply = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly formError = signal<string | null>(null);
  protected readonly isDeleteConfirmationOpen = signal(false);
  protected readonly aiError = signal<string | null>(null);
  protected readonly commentError = signal<string | null>(null);
  protected readonly attachmentError = signal<string | null>(null);
  protected readonly activityError = signal<string | null>(null);

  protected readonly form = signal<WorkRequestForm>({
    clientId: '',
    title: '',
    description: '',
    status: 'NEW',
    priority: 'MEDIUM',
    dueDate: '',
  });
  protected readonly commentForm = signal<CommentForm>({
    body: '',
  });
  protected readonly attachmentForm = signal<AttachmentForm>({
    file: null,
  });

  protected readonly selectedTitle = computed(
    () => this.selectedWorkRequest()?.title ?? 'New request',
  );
  protected readonly deleteConfirmationMessage = computed(
    () => `Delete “${this.selectedWorkRequest()?.title ?? 'this request'}”? This action cannot be undone.`,
  );
  protected readonly canEditSelected = computed(
    () => this.authState.canManage() || this.selectedWorkRequest() === null,
  );
  protected readonly submitLabel = computed(() => {
    if (this.isSaving()) {
      return this.selectedWorkRequest() ? 'Updating...' : 'Creating...';
    }

    return this.selectedWorkRequest() ? 'Update request' : 'Create request';
  });

  private readonly aiAssistantService = inject(AiAssistantService);
  private readonly activityEventService = inject(ActivityEventService);
  private readonly attachmentService = inject(RequestAttachmentService);
  private readonly clientService = inject(ClientService);
  private readonly commentService = inject(CommentService);
  private readonly workRequestService = inject(WorkRequestService);

  constructor() {
    this.refreshData();
  }

  protected refreshData(): void {
    this.loadClients();
    this.loadWorkRequests();

    const selected = this.selectedWorkRequest();
    if (selected) {
      this.loadSelectedCollaboration(selected.id);
    }
  }

  protected loadWorkRequests(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.workRequestService.findAll(this.normalizedFilters()).subscribe({
      next: (workRequests) => {
        this.workRequests.set(workRequests);
        this.isLoading.set(false);

        const selected = this.selectedWorkRequest();
        if (selected) {
          this.selectedWorkRequest.set(
            workRequests.find((workRequest) => workRequest.id === selected.id) ?? selected,
          );
        }
      },
      error: () => {
        this.error.set('Requests could not be loaded.');
        this.isLoading.set(false);
      },
    });
  }

  protected loadClients(): void {
    this.clientService.findAll().subscribe({
      next: (clients) => {
        this.clients.set(clients);

        if (!this.form().clientId && clients.length > 0) {
          this.updateField('clientId', clients[0].id);
        }
      },
      error: () => this.error.set('Clients could not be loaded.'),
    });
  }

  protected startCreate(): void {
    this.formError.set(null);
    this.commentError.set(null);
    this.attachmentError.set(null);
    this.activityError.set(null);
    this.selectedWorkRequest.set(null);
    this.requestComments.set([]);
    this.requestAttachments.set([]);
    this.activityEvents.set([]);
    this.resetAiAssistant();
    this.attachmentForm.update((form) => ({
      ...form,
      file: null,
    }));
    this.form.set({
      clientId: this.clients()[0]?.id ?? '',
      title: '',
      description: '',
      status: 'NEW',
      priority: 'MEDIUM',
      dueDate: '',
    });
  }

  protected selectWorkRequest(workRequest: WorkRequest): void {
    this.formError.set(null);
    this.commentError.set(null);
    this.attachmentError.set(null);
    this.activityError.set(null);
    this.selectedWorkRequest.set(workRequest);
    this.resetAiAssistant();
    this.loadSelectedCollaboration(workRequest.id);
    this.form.set({
      clientId: workRequest.clientId,
      title: workRequest.title,
      description: workRequest.description ?? '',
      status: workRequest.status,
      priority: workRequest.priority,
      dueDate: workRequest.dueDate ?? '',
    });
  }

  protected generateRequestSummary(): void {
    const selected = this.selectedWorkRequest();

    if (!selected) {
      return;
    }

    this.isGeneratingSummary.set(true);
    this.aiCopyMessage.set('');
    this.aiError.set(null);

    this.aiAssistantService.summarizeRequestThread(selected.id).subscribe({
      next: (response) => {
        this.aiSummary.set(response.content);
        this.aiSummarySource.set(response.source);
        this.isGeneratingSummary.set(false);
      },
      error: () => {
        this.aiError.set('AI summary could not be generated.');
        this.isGeneratingSummary.set(false);
      },
    });
  }

  protected draftClientReply(): void {
    const selected = this.selectedWorkRequest();

    if (!selected) {
      return;
    }

    this.isDraftingReply.set(true);
    this.aiCopyMessage.set('');
    this.aiError.set(null);

    this.aiAssistantService.draftClientReply(selected.id, this.aiTone()).subscribe({
      next: (response) => {
        this.aiDraft.set(response.content);
        this.aiDraftSource.set(response.source);
        this.isDraftingReply.set(false);
      },
      error: () => {
        this.aiError.set('AI reply draft could not be generated.');
        this.isDraftingReply.set(false);
      },
    });
  }

  protected updateAiTone(tone: DraftClientReplyTone): void {
    this.aiTone.set(tone);
    this.aiCopyMessage.set('');
  }

  protected aiSourceLabel(source: AiAssistantSource): string {
    return source === 'OPENAI' ? 'OpenAI generated' : 'Local fallback';
  }

  protected async copyAiDraft(): Promise<void> {
    const draft = this.aiDraft();

    if (!draft) {
      return;
    }

    try {
      await navigator.clipboard.writeText(draft);
      this.aiCopyMessage.set('Draft copied.');
    } catch {
      this.aiError.set('Draft could not be copied.');
    }
  }

  protected saveWorkRequest(): void {
    const request = this.normalizedRequest();
    const validationError = this.validateRequest(request);

    if (validationError) {
      this.formError.set(validationError);
      return;
    }

    this.isSaving.set(true);
    this.formError.set(null);

    const selected = this.selectedWorkRequest();
    const save = selected
      ? this.workRequestService.update(selected.id, request)
      : this.workRequestService.create(request);

    save.subscribe({
      next: (workRequest) => {
        this.isSaving.set(false);
        this.selectedWorkRequest.set(workRequest);
        this.resetAiAssistant();
        this.form.set({
          clientId: workRequest.clientId,
          title: workRequest.title,
          description: workRequest.description ?? '',
          status: workRequest.status,
          priority: workRequest.priority,
          dueDate: workRequest.dueDate ?? '',
        });
        this.keepActiveFiltersAligned(workRequest);
        this.loadWorkRequests();
        this.loadSelectedCollaboration(workRequest.id);
      },
      error: () => {
        this.formError.set('Request could not be saved.');
        this.isSaving.set(false);
      },
    });
  }

  protected updateSelectedStatus(status: WorkRequestStatus): void {
    const selected = this.selectedWorkRequest();

    if (!selected) {
      return;
    }

    this.isSaving.set(true);
    this.formError.set(null);

    this.workRequestService.updateStatus(selected.id, status).subscribe({
      next: (workRequest) => {
        this.isSaving.set(false);
        this.selectedWorkRequest.set(workRequest);
        this.resetAiAssistant();
        this.updateField('status', workRequest.status);
        this.keepActiveFiltersAligned(workRequest);
        this.loadWorkRequests();
        this.loadSelectedCollaboration(workRequest.id);
      },
      error: () => {
        this.formError.set('Request status could not be updated.');
        this.isSaving.set(false);
      },
    });
  }

  protected requestWorkRequestDeletion(): void {
    if (this.selectedWorkRequest()) {
      this.isDeleteConfirmationOpen.set(true);
    }
  }

  protected cancelWorkRequestDeletion(): void {
    this.isDeleteConfirmationOpen.set(false);
  }

  protected deleteSelectedWorkRequest(): void {
    const selected = this.selectedWorkRequest();

    if (!selected) {
      this.isDeleteConfirmationOpen.set(false);
      return;
    }

    this.isDeleteConfirmationOpen.set(false);
    this.isSaving.set(true);
    this.formError.set(null);

    this.workRequestService.delete(selected.id).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.startCreate();
        this.loadWorkRequests();
      },
      error: () => {
        this.formError.set('Request could not be deleted.');
        this.isSaving.set(false);
      },
    });
  }

  protected updateField<K extends keyof WorkRequestForm>(field: K, value: WorkRequestForm[K]): void {
    this.form.update((form) => ({
      ...form,
      [field]: value,
    }));
  }

  protected updateCommentField<K extends keyof CommentForm>(field: K, value: CommentForm[K]): void {
    this.commentError.set(null);
    this.commentForm.update((form) => ({
      ...form,
      [field]: value,
    }));
  }

  protected updateAttachmentFile(event: Event): void {
    const input = event.target as HTMLInputElement;

    this.attachmentError.set(null);
    this.attachmentForm.update((form) => ({
      ...form,
      file: input.files?.[0] ?? null,
    }));
  }

  protected addComment(): void {
    const selected = this.selectedWorkRequest();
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
      workRequestId: selected.id,
      projectTaskId: null,
      body,
    }).subscribe({
      next: () => {
        this.isSavingComment.set(false);
        this.resetAiAssistant();
        this.commentForm.set({
          body: '',
        });
        this.loadSelectedCollaboration(selected.id);
      },
      error: () => {
        this.commentError.set('Comment could not be saved.');
        this.isSavingComment.set(false);
      },
    });
  }

  protected uploadAttachment(fileInput: HTMLInputElement): void {
    const selected = this.selectedWorkRequest();
    const form = this.attachmentForm();

    if (!selected) {
      return;
    }

    if (!form.file) {
      this.attachmentError.set('Choose a file to upload.');
      return;
    }

    this.isUploadingAttachment.set(true);
    this.attachmentError.set(null);

    this.attachmentService.upload(selected.id, form.file).subscribe({
      next: () => {
        this.isUploadingAttachment.set(false);
        this.resetAiAssistant();
        this.attachmentForm.set({
          file: null,
        });
        fileInput.value = '';
        this.loadSelectedCollaboration(selected.id);
      },
      error: () => {
        this.attachmentError.set('File could not be uploaded.');
        this.isUploadingAttachment.set(false);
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

  protected updateFilter<K extends keyof WorkRequestFilters>(field: K, value: WorkRequestFilters[K]): void {
    this.filters.update((filters) => ({
      ...filters,
      [field]: value,
    }));
  }

  protected resetFilters(): void {
    this.filters.set({
      status: '',
      priority: '',
      clientId: '',
    });
    this.loadWorkRequests();
  }

  protected statusLabel(status: WorkRequestStatus): string {
    const labels: Record<WorkRequestStatus, string> = {
      NEW: 'New',
      IN_PROGRESS: 'In progress',
      WAITING_ON_CLIENT: 'Waiting on client',
      RESOLVED: 'Resolved',
      CLOSED: 'Closed',
    };

    return labels[status];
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

  protected activityLabel(eventType: ActivityEventType): string {
    const labels: Record<ActivityEventType, string> = {
      WORK_REQUEST_CREATED: 'Request created',
      WORK_REQUEST_STATUS_CHANGED: 'Request status changed',
      PROJECT_TASK_CREATED: 'Task created',
      PROJECT_TASK_STATUS_CHANGED: 'Task status changed',
      COMMENT_ADDED: 'Comment added',
      FILE_UPLOADED: 'File uploaded',
    };

    return labels[eventType];
  }

  protected formatDateTime(value: string): string {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));
  }

  protected formatFileSize(sizeBytes: number): string {
    if (sizeBytes < 1024) {
      return `${sizeBytes} B`;
    }

    if (sizeBytes < 1024 * 1024) {
      return `${(sizeBytes / 1024).toFixed(1)} KB`;
    }

    return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  protected attachmentDownloadUrl(id: string): string {
    return this.attachmentService.downloadUrl(id);
  }

  private normalizedRequest(): WorkRequestForm {
    const form = this.form();

    return {
      clientId: form.clientId,
      title: form.title.trim(),
      description: this.emptyToNull(form.description),
      status: this.authState.canManage() ? form.status : 'NEW',
      priority: form.priority,
      dueDate: this.emptyToNull(form.dueDate),
    };
  }

  private normalizedFilters(): WorkRequestFilters {
    const filters = this.filters();

    return {
      status: filters.status || undefined,
      priority: filters.priority || undefined,
      clientId: filters.clientId || undefined,
    };
  }

  private validateRequest(request: WorkRequestForm): string | null {
    if (!request.clientId) {
      return 'Client is required.';
    }

    if (!request.title) {
      return 'Request title is required.';
    }

    if (request.dueDate && !this.isValidDueDate(request.dueDate)) {
      return 'Due date must use YYYY-MM-DD with a valid 4-digit year.';
    }

    return null;
  }

  private keepActiveFiltersAligned(workRequest: WorkRequest): void {
    this.filters.update((filters) => ({
      status: filters.status && filters.status !== workRequest.status ? workRequest.status : filters.status,
      priority:
        filters.priority && filters.priority !== workRequest.priority
          ? workRequest.priority
          : filters.priority,
      clientId: filters.clientId && filters.clientId !== workRequest.clientId ? workRequest.clientId : filters.clientId,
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

  private loadSelectedCollaboration(workRequestId: string): void {
    this.isLoadingCollaboration.set(true);
    this.commentError.set(null);
    this.activityError.set(null);
    this.loadSelectedAttachments(workRequestId);

    this.commentService.findAll({ workRequestId }).subscribe({
      next: (comments) => {
        this.requestComments.set(comments);
        this.isLoadingCollaboration.set(false);
      },
      error: () => {
        this.commentError.set('Request comments could not be loaded.');
        this.isLoadingCollaboration.set(false);
      },
    });

    this.activityEventService.findForWorkRequest(workRequestId).subscribe({
      next: (activityEvents) => this.activityEvents.set(activityEvents),
      error: () => this.activityError.set('Request activity could not be loaded.'),
    });
  }

  private loadSelectedAttachments(workRequestId: string): void {
    this.isLoadingAttachments.set(true);
    this.attachmentError.set(null);

    this.attachmentService.findForWorkRequest(workRequestId).subscribe({
      next: (attachments) => {
        this.requestAttachments.set(attachments);
        this.isLoadingAttachments.set(false);
      },
      error: () => {
        this.attachmentError.set('Request files could not be loaded.');
        this.isLoadingAttachments.set(false);
      },
    });
  }

  private resetAiAssistant(): void {
    this.aiError.set(null);
    this.aiSummary.set('');
    this.aiSummarySource.set(null);
    this.aiDraft.set('');
    this.aiDraftSource.set(null);
    this.aiTone.set('professional');
    this.aiCopyMessage.set('');
    this.isGeneratingSummary.set(false);
    this.isDraftingReply.set(false);
  }
}
