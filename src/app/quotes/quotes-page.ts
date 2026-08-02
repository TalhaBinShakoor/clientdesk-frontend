import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { AuthState } from '../auth/auth-state.service';
import { Client, ClientService } from '../client.service';
import { ConfirmationDialog } from '../shared/confirmation-dialog/confirmation-dialog';
import {
  Quote,
  QuoteCreateRequest,
  QuoteFilters,
  QuoteService,
  QuoteStatus,
} from '../quote.service';
import { WorkRequest, WorkRequestService } from '../work-request.service';

type QuoteFormLineItem = {
  description: string;
  quantity: string | number;
  unitPrice: string | number;
};

type RemovedQuoteLineItem = {
  lineItem: QuoteFormLineItem;
  index: number;
};

type QuoteForm = {
  clientId: string;
  workRequestId: string;
  quoteNumber: string;
  title: string;
  status: QuoteStatus;
  currency: string;
  taxAmount: string | number;
  validUntil: string;
  notes: string;
  lineItems: QuoteFormLineItem[];
};

@Component({
  selector: 'app-quotes-page',
  imports: [FormsModule, ConfirmationDialog],
  templateUrl: './quotes-page.html',
  styleUrl: './quotes-page.scss',
})
export class QuotesPage {
  protected readonly authState = inject(AuthState);
  protected readonly clients = signal<Client[]>([]);
  protected readonly workRequests = signal<WorkRequest[]>([]);
  protected readonly quotes = signal<Quote[]>([]);
  protected readonly selectedQuote = signal<Quote | null>(null);
  protected readonly filters = signal<QuoteFilters>({
    status: '',
    clientId: '',
    workRequestId: '',
  });
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly formError = signal<string | null>(null);
  protected readonly isDeleteConfirmationOpen = signal(false);
  protected readonly removedLineItem = signal<RemovedQuoteLineItem | null>(null);

  protected readonly form = signal<QuoteForm>(this.emptyForm());
  protected readonly statuses: QuoteStatus[] = ['DRAFT', 'SENT', 'APPROVED', 'DECLINED'];

  protected readonly selectedTitle = computed(() => this.selectedQuote()?.title ?? 'New quote');
  protected readonly deleteConfirmationMessage = computed(
    () => `Delete “${this.selectedQuote()?.quoteNumber ?? 'this quote'}”? This action cannot be undone.`,
  );
  protected readonly submitLabel = computed(() => {
    if (this.isSaving()) {
      return this.selectedQuote() ? 'Updating...' : 'Creating...';
    }

    return this.selectedQuote() ? 'Update quote' : 'Create quote';
  });
  protected readonly matchingWorkRequests = computed(() =>
    this.workRequests().filter((workRequest) => workRequest.clientId === this.form().clientId),
  );
  protected readonly previewSubtotal = computed(() =>
    this.form().lineItems.reduce(
      (total, lineItem) => total + this.parseAmount(lineItem.quantity) * this.parseAmount(lineItem.unitPrice),
      0,
    ),
  );
  protected readonly previewTaxAmount = computed(() => this.parseAmount(this.form().taxAmount));
  protected readonly previewTotal = computed(() => this.previewSubtotal() + this.previewTaxAmount());

  private readonly clientService = inject(ClientService);
  private readonly quoteService = inject(QuoteService);
  private readonly workRequestService = inject(WorkRequestService);

  constructor() {
    this.refreshData();
  }

  protected refreshData(): void {
    this.loadClients();
    this.loadWorkRequests();
    this.loadQuotes();
  }

  protected loadQuotes(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.quoteService.findAll(this.normalizedFilters()).subscribe({
      next: (quotes) => {
        this.quotes.set(quotes);
        this.isLoading.set(false);

        const selected = this.selectedQuote();
        if (selected) {
          this.selectedQuote.set(quotes.find((quote) => quote.id === selected.id) ?? selected);
        } else if (!this.authState.canManage() && quotes.length > 0) {
          this.selectQuote(quotes[0]);
        }
      },
      error: () => {
        this.error.set('Quotes could not be loaded.');
        this.isLoading.set(false);
      },
    });
  }

  protected loadClients(): void {
    this.clientService.findAll().subscribe({
      next: (clients) => {
        this.clients.set(clients);

        if (!this.form().clientId && clients.length > 0) {
          this.updateClientId(clients[0].id);
        }
      },
      error: () => this.error.set('Clients could not be loaded.'),
    });
  }

  protected loadWorkRequests(): void {
    this.workRequestService.findAll().subscribe({
      next: (workRequests) => this.workRequests.set(workRequests),
      error: () => this.error.set('Work requests could not be loaded.'),
    });
  }

  protected startCreate(): void {
    this.formError.set(null);
    this.removedLineItem.set(null);
    this.selectedQuote.set(null);
    this.form.set(this.emptyForm(this.clients()[0]?.id ?? ''));
  }

  protected selectQuote(quote: Quote): void {
    this.formError.set(null);
    this.removedLineItem.set(null);
    this.selectedQuote.set(quote);
    this.form.set({
      clientId: quote.clientId,
      workRequestId: quote.workRequestId ?? '',
      quoteNumber: quote.quoteNumber,
      title: quote.title,
      status: quote.status,
      currency: quote.currency,
      taxAmount: String(quote.taxAmount),
      validUntil: quote.validUntil ?? '',
      notes: quote.notes ?? '',
      lineItems: quote.lineItems.map((lineItem) => ({
        description: lineItem.description,
        quantity: String(lineItem.quantity),
        unitPrice: String(lineItem.unitPrice),
      })),
    });
  }

  protected saveQuote(): void {
    const request = this.normalizedRequest();
    const validationError = this.validateRequest(request);

    if (validationError) {
      this.formError.set(validationError);
      return;
    }

    this.isSaving.set(true);
    this.formError.set(null);

    const selected = this.selectedQuote();
    const save = selected
      ? this.quoteService.update(selected.id, request)
      : this.quoteService.create(request);

    save.subscribe({
      next: (quote) => {
        this.isSaving.set(false);
        this.removedLineItem.set(null);
        this.selectedQuote.set(quote);
        this.form.set(this.toForm(quote));
        this.keepActiveFiltersAligned(quote);
        this.loadQuotes();
      },
      error: () => {
        this.formError.set('Quote could not be saved.');
        this.isSaving.set(false);
      },
    });
  }

  protected updateSelectedStatus(status: QuoteStatus): void {
    const selected = this.selectedQuote();

    if (!selected) {
      return;
    }

    this.isSaving.set(true);
    this.formError.set(null);

    this.quoteService.updateStatus(selected.id, status).subscribe({
      next: (quote) => {
        this.isSaving.set(false);
        this.removedLineItem.set(null);
        this.selectedQuote.set(quote);
        this.form.set(this.toForm(quote));
        this.keepActiveFiltersAligned(quote);
        this.loadQuotes();
      },
      error: () => {
        this.formError.set('Quote status could not be updated.');
        this.isSaving.set(false);
      },
    });
  }

  protected requestQuoteDeletion(): void {
    if (this.selectedQuote()) {
      this.isDeleteConfirmationOpen.set(true);
    }
  }

  protected cancelQuoteDeletion(): void {
    this.isDeleteConfirmationOpen.set(false);
  }

  protected deleteSelectedQuote(): void {
    const selected = this.selectedQuote();

    if (!selected) {
      this.isDeleteConfirmationOpen.set(false);
      return;
    }

    this.isDeleteConfirmationOpen.set(false);
    this.isSaving.set(true);
    this.formError.set(null);

    this.quoteService.delete(selected.id).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.startCreate();
        this.loadQuotes();
      },
      error: () => {
        this.formError.set('Quote could not be deleted.');
        this.isSaving.set(false);
      },
    });
  }

  protected updateField<K extends keyof QuoteForm>(field: K, value: QuoteForm[K]): void {
    this.form.update((form) => ({
      ...form,
      [field]: value,
    }));
  }

  protected updateClientId(clientId: string): void {
    this.form.update((form) => ({
      ...form,
      clientId,
      workRequestId: '',
    }));
  }

  protected updateFilter<K extends keyof QuoteFilters>(field: K, value: QuoteFilters[K]): void {
    this.filters.update((filters) => ({
      ...filters,
      [field]: value,
      ...(field === 'clientId' ? { workRequestId: '' } : {}),
    }));
  }

  protected addLineItem(): void {
    this.form.update((form) => ({
      ...form,
      lineItems: [
        ...form.lineItems,
        {
          description: '',
          quantity: '1',
          unitPrice: '0',
        },
      ],
    }));
  }

  protected removeLineItem(index: number): void {
    const lineItems = this.form().lineItems;
    const lineItem = lineItems[index];

    if (!lineItem || lineItems.length === 1) {
      return;
    }

    this.removedLineItem.set({
      lineItem: { ...lineItem },
      index,
    });
    this.form.update((form) => ({
      ...form,
      lineItems: form.lineItems.filter((_, lineIndex) => lineIndex !== index),
    }));
  }

  protected undoLineItemRemoval(): void {
    const removed = this.removedLineItem();

    if (!removed) {
      return;
    }

    this.form.update((form) => {
      const insertionIndex = Math.min(removed.index, form.lineItems.length);

      return {
        ...form,
        lineItems: [
          ...form.lineItems.slice(0, insertionIndex),
          { ...removed.lineItem },
          ...form.lineItems.slice(insertionIndex),
        ],
      };
    });
    this.removedLineItem.set(null);
  }

  protected dismissLineItemRemoval(): void {
    this.removedLineItem.set(null);
  }

  protected updateLineItem<K extends keyof QuoteFormLineItem>(
    index: number,
    field: K,
    value: QuoteFormLineItem[K],
  ): void {
    this.form.update((form) => ({
      ...form,
      lineItems: form.lineItems.map((lineItem, lineIndex) =>
        lineIndex === index
          ? {
              ...lineItem,
              [field]: value,
            }
          : lineItem,
      ),
    }));
  }

  protected filteredWorkRequests(clientId: string): WorkRequest[] {
    return this.workRequests().filter((workRequest) => workRequest.clientId === clientId);
  }

  protected money(value: number, currency = this.form().currency || 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(value);
  }

  protected parseAmount(value: string | number | null): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  protected statusLabel(status: QuoteStatus): string {
    return status === 'DRAFT'
      ? 'Draft'
      : status === 'SENT'
        ? 'Sent'
        : status === 'APPROVED'
          ? 'Approved'
          : 'Declined';
  }

  private validateRequest(request: QuoteCreateRequest): string | null {
    if (!request.clientId) {
      return 'Client is required.';
    }

    if (!request.quoteNumber) {
      return 'Quote number is required.';
    }

    if (!request.title) {
      return 'Quote title is required.';
    }

    if (!request.currency || request.currency.length !== 3) {
      return 'Currency must be a 3-letter code.';
    }

    if (request.taxAmount !== null && request.taxAmount < 0) {
      return 'Tax amount cannot be negative.';
    }

    if (request.lineItems.length === 0) {
      return 'At least one line item is required.';
    }

    for (const lineItem of request.lineItems) {
      if (!lineItem.description) {
        return 'Each line item needs a description.';
      }

      if (lineItem.quantity <= 0) {
        return 'Line item quantity must be greater than zero.';
      }

      if (lineItem.unitPrice < 0) {
        return 'Line item unit price cannot be negative.';
      }
    }

    return null;
  }

  private normalizedRequest(): QuoteCreateRequest {
    const form = this.form();

    return {
      clientId: form.clientId,
      workRequestId: this.emptyToNull(form.workRequestId),
      quoteNumber: form.quoteNumber.trim(),
      title: form.title.trim(),
      status: form.status,
      currency: this.emptyToNull(form.currency)?.toUpperCase() ?? null,
      taxAmount: this.emptyToNumber(form.taxAmount),
      validUntil: this.emptyToNull(form.validUntil),
      notes: this.emptyToNull(form.notes),
      lineItems: form.lineItems.map((lineItem) => ({
        description: lineItem.description.trim(),
        quantity: this.parseAmount(lineItem.quantity),
        unitPrice: this.parseAmount(lineItem.unitPrice),
      })),
    };
  }

  private normalizedFilters(): QuoteFilters {
    const filters = this.filters();

    return {
      status: filters.status || '',
      clientId: filters.clientId || '',
      workRequestId: filters.workRequestId || '',
    };
  }

  private keepActiveFiltersAligned(quote: Quote): void {
    const filters = this.filters();

    if (filters.status && filters.status !== quote.status) {
      this.updateFilter('status', '');
    }

    if (filters.clientId && filters.clientId !== quote.clientId) {
      this.updateFilter('clientId', '');
    }

    if (filters.workRequestId && filters.workRequestId !== quote.workRequestId) {
      this.updateFilter('workRequestId', '');
    }
  }

  private toForm(quote: Quote): QuoteForm {
    return {
      clientId: quote.clientId,
      workRequestId: quote.workRequestId ?? '',
      quoteNumber: quote.quoteNumber,
      title: quote.title,
      status: quote.status,
      currency: quote.currency,
      taxAmount: String(quote.taxAmount),
      validUntil: quote.validUntil ?? '',
      notes: quote.notes ?? '',
      lineItems: quote.lineItems.map((lineItem) => ({
        description: lineItem.description,
        quantity: String(lineItem.quantity),
        unitPrice: String(lineItem.unitPrice),
      })),
    };
  }

  private emptyForm(clientId = ''): QuoteForm {
    return {
      clientId,
      workRequestId: '',
      quoteNumber: `Q-${new Date().getFullYear()}-001`,
      title: '',
      status: 'DRAFT',
      currency: 'USD',
      taxAmount: '0',
      validUntil: '',
      notes: '',
      lineItems: [
        {
          description: '',
          quantity: '1',
          unitPrice: '0',
        },
      ],
    };
  }

  private emptyToNull(value: string | number | null): string | null {
    const trimmed = value == null ? '' : String(value).trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private emptyToNumber(value: string | number | null): number | null {
    const trimmed = value == null ? '' : String(value).trim();
    return trimmed.length > 0 ? this.parseAmount(trimmed) : null;
  }

}
