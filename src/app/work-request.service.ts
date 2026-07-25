import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { API_BASE_URL } from './api.config';
import { ApiPage } from './api-page';

export type WorkRequestStatus = 'NEW' | 'IN_PROGRESS' | 'WAITING_ON_CLIENT' | 'RESOLVED' | 'CLOSED';
export type WorkRequestPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface WorkRequest {
  id: string;
  clientId: string;
  clientCompanyName: string;
  title: string;
  description: string | null;
  status: WorkRequestStatus;
  priority: WorkRequestPriority;
  requestedBy: string | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkRequestCreateRequest {
  clientId: string;
  title: string;
  description: string | null;
  status: WorkRequestStatus | null;
  priority: WorkRequestPriority | null;
  dueDate: string | null;
}

export interface WorkRequestUpdateRequest {
  clientId: string;
  title: string;
  description: string | null;
  status: WorkRequestStatus | null;
  priority: WorkRequestPriority | null;
  dueDate: string | null;
}

export interface WorkRequestFilters {
  status?: WorkRequestStatus | '';
  priority?: WorkRequestPriority | '';
  clientId?: string;
}

@Injectable({
  providedIn: 'root',
})
export class WorkRequestService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/work-requests`;

  findAll(filters: WorkRequestFilters = {}): Observable<WorkRequest[]> {
    let params = new HttpParams();

    if (filters.status) {
      params = params.set('status', filters.status);
    }

    if (filters.priority) {
      params = params.set('priority', filters.priority);
    }

    if (filters.clientId) {
      params = params.set('clientId', filters.clientId);
    }

    return this.http
      .get<ApiPage<WorkRequest>>(this.apiUrl, { params })
      .pipe(map((page) => page.content));
  }

  create(request: WorkRequestCreateRequest): Observable<WorkRequest> {
    return this.http.post<WorkRequest>(this.apiUrl, request);
  }

  update(id: string, request: WorkRequestUpdateRequest): Observable<WorkRequest> {
    return this.http.put<WorkRequest>(`${this.apiUrl}/${id}`, request);
  }

  updateStatus(id: string, status: WorkRequestStatus): Observable<WorkRequest> {
    return this.http.patch<WorkRequest>(`${this.apiUrl}/${id}/status`, { status });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
