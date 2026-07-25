import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { API_BASE_URL } from './api.config';
import { ApiPage } from './api-page';

export type QuoteStatus = 'DRAFT' | 'SENT' | 'APPROVED' | 'DECLINED';

export interface QuoteLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  sortOrder: number;
}

export interface Quote {
  id: string;
  clientId: string;
  clientCompanyName: string;
  workRequestId: string | null;
  workRequestTitle: string | null;
  quoteNumber: string;
  title: string;
  status: QuoteStatus;
  currency: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  validUntil: string | null;
  notes: string | null;
  lineItems: QuoteLineItem[];
  createdAt: string;
  updatedAt: string;
}

export interface QuoteLineItemRequest {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface QuoteCreateRequest {
  clientId: string;
  workRequestId: string | null;
  quoteNumber: string;
  title: string;
  status: QuoteStatus | null;
  currency: string | null;
  taxAmount: number | null;
  validUntil: string | null;
  notes: string | null;
  lineItems: QuoteLineItemRequest[];
}

export interface QuoteUpdateRequest {
  clientId: string;
  workRequestId: string | null;
  quoteNumber: string;
  title: string;
  status: QuoteStatus | null;
  currency: string | null;
  taxAmount: number | null;
  validUntil: string | null;
  notes: string | null;
  lineItems: QuoteLineItemRequest[];
}

export interface QuoteFilters {
  status?: QuoteStatus | '';
  clientId?: string;
  workRequestId?: string;
}

@Injectable({
  providedIn: 'root',
})
export class QuoteService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/quotes`;

  findAll(filters: QuoteFilters = {}): Observable<Quote[]> {
    let params = new HttpParams();

    if (filters.status) {
      params = params.set('status', filters.status);
    }

    if (filters.clientId) {
      params = params.set('clientId', filters.clientId);
    }

    if (filters.workRequestId) {
      params = params.set('workRequestId', filters.workRequestId);
    }

    return this.http.get<ApiPage<Quote>>(this.apiUrl, { params }).pipe(map((page) => page.content));
  }

  create(request: QuoteCreateRequest): Observable<Quote> {
    return this.http.post<Quote>(this.apiUrl, request);
  }

  update(id: string, request: QuoteUpdateRequest): Observable<Quote> {
    return this.http.put<Quote>(`${this.apiUrl}/${id}`, request);
  }

  updateStatus(id: string, status: QuoteStatus): Observable<Quote> {
    return this.http.patch<Quote>(`${this.apiUrl}/${id}/status`, { status });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
