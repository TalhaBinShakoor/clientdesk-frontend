import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { AuthState } from '../auth/auth-state.service';
import { Client, ClientRequest, ClientService, ClientStatus } from '../client.service';

@Component({
  selector: 'app-clients-page',
  imports: [FormsModule],
  templateUrl: './clients-page.html',
  styleUrl: './clients-page.scss',
})
export class ClientsPage {
  protected readonly authState = inject(AuthState);
  protected readonly clients = signal<Client[]>([]);
  protected readonly selectedClient = signal<Client | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = signal<ClientRequest>({
    companyName: '',
    contactName: '',
    email: '',
    phone: '',
    status: 'LEAD',
    notes: '',
  });

  protected readonly selectedTitle = computed(
    () => this.selectedClient()?.companyName ?? 'New client',
  );
  protected readonly submitLabel = computed(() => {
    if (this.isSaving()) {
      return this.selectedClient() ? 'Updating...' : 'Creating...';
    }

    return this.selectedClient() ? 'Update client' : 'Create client';
  });
  private readonly clientService = inject(ClientService);

  constructor() {
    this.loadClients();
  }

  protected loadClients(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.clientService.findAll().subscribe({
      next: (clients) => {
        this.clients.set(clients);
        this.isLoading.set(false);

        const selected = this.selectedClient();
        if (selected) {
          this.selectedClient.set(clients.find((client) => client.id === selected.id) ?? null);
        } else if (!this.authState.canManage() && clients.length > 0) {
          this.selectClient(clients[0]);
        }
      },
      error: () => {
        this.error.set('Clients could not be loaded.');
        this.isLoading.set(false);
      },
    });
  }

  protected startCreate(): void {
    this.formError.set(null);
    this.selectedClient.set(null);
    this.form.set({
      companyName: '',
      contactName: '',
      email: '',
      phone: '',
      status: 'LEAD',
      notes: '',
    });
  }

  protected selectClient(client: Client): void {
    this.formError.set(null);
    this.selectedClient.set(client);
    this.form.set({
      companyName: client.companyName,
      contactName: client.contactName ?? '',
      email: client.email ?? '',
      phone: client.phone ?? '',
      status: client.status,
      notes: client.notes ?? '',
    });
  }

  protected saveClient(): void {
    const request = this.normalizedRequest();

    const validationError = this.validateRequest(request);

    if (validationError) {
      this.formError.set(validationError);
      return;
    }

    this.isSaving.set(true);
    this.formError.set(null);

    const selected = this.selectedClient();
    const save = selected
      ? this.clientService.update(selected.id, request)
      : this.clientService.create(request);

    save.subscribe({
      next: (client) => {
        this.isSaving.set(false);
        this.selectedClient.set(client);
        this.form.set({
          companyName: client.companyName,
          contactName: client.contactName ?? '',
          email: client.email ?? '',
          phone: client.phone ?? '',
          status: client.status,
          notes: client.notes ?? '',
        });
        this.loadClients();
      },
      error: () => {
        this.formError.set('Client could not be saved.');
        this.isSaving.set(false);
      },
    });
  }

  protected deleteSelectedClient(): void {
    const selected = this.selectedClient();

    if (!selected) {
      return;
    }

    const confirmed = window.confirm(`Delete ${selected.companyName}? This cannot be undone.`);

    if (!confirmed) {
      return;
    }

    this.isSaving.set(true);
    this.formError.set(null);

    this.clientService.delete(selected.id).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.startCreate();
        this.loadClients();
      },
      error: () => {
        this.formError.set('Client could not be deleted.');
        this.isSaving.set(false);
      },
    });
  }

  protected updateField<K extends keyof ClientRequest>(field: K, value: ClientRequest[K]): void {
    this.form.update((form) => ({
      ...form,
      [field]: value,
    }));
  }

  protected statusLabel(status: ClientStatus): string {
    return status === 'LEAD' ? 'Lead' : status === 'ACTIVE' ? 'Active' : 'Inactive';
  }

  private validateRequest(request: ClientRequest): string | null {
    if (!request.companyName) {
      return 'Company name is required.';
    }

    if (request.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(request.email)) {
      return 'Email must be a valid email address.';
    }

    if (request.phone && !/^[+()\-\s\d]{7,50}$/.test(request.phone)) {
      return 'Phone can only contain digits, spaces, +, -, and parentheses.';
    }

    return null;
  }

  private normalizedRequest(): ClientRequest {
    const form = this.form();

    return {
      companyName: form.companyName.trim(),
      contactName: this.emptyToNull(form.contactName),
      email: this.emptyToNull(form.email),
      phone: this.emptyToNull(form.phone),
      status: form.status,
      notes: this.emptyToNull(form.notes),
    };
  }

  private emptyToNull(value: string | null): string | null {
    const trimmed = value?.trim() ?? '';
    return trimmed.length > 0 ? trimmed : null;
  }
}
