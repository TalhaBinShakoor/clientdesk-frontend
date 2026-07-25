import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { API_BASE_URL } from './api.config';
import { ApiPage } from './api-page';

export type ProjectTaskStatus = 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'DONE';

export interface ProjectTask {
  id: string;
  workRequestId: string;
  workRequestTitle: string;
  clientCompanyName: string;
  title: string;
  description: string | null;
  status: ProjectTaskStatus;
  assignee: string | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectTaskCreateRequest {
  workRequestId: string;
  title: string;
  description: string | null;
  status: ProjectTaskStatus | null;
  assignee: string | null;
  dueDate: string | null;
}

export interface ProjectTaskUpdateRequest {
  workRequestId: string;
  title: string;
  description: string | null;
  status: ProjectTaskStatus | null;
  assignee: string | null;
  dueDate: string | null;
}

export interface ProjectTaskFilters {
  status?: ProjectTaskStatus | '';
  assignee?: string;
  workRequestId?: string;
}

@Injectable({
  providedIn: 'root',
})
export class ProjectTaskService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/project-tasks`;

  findAll(filters: ProjectTaskFilters = {}): Observable<ProjectTask[]> {
    let params = new HttpParams();

    if (filters.status) {
      params = params.set('status', filters.status);
    }

    if (filters.assignee) {
      params = params.set('assignee', filters.assignee);
    }

    if (filters.workRequestId) {
      params = params.set('workRequestId', filters.workRequestId);
    }

    return this.http
      .get<ApiPage<ProjectTask>>(this.apiUrl, { params })
      .pipe(map((page) => page.content));
  }

  create(request: ProjectTaskCreateRequest): Observable<ProjectTask> {
    return this.http.post<ProjectTask>(this.apiUrl, request);
  }

  update(id: string, request: ProjectTaskUpdateRequest): Observable<ProjectTask> {
    return this.http.put<ProjectTask>(`${this.apiUrl}/${id}`, request);
  }

  updateStatus(id: string, status: ProjectTaskStatus): Observable<ProjectTask> {
    return this.http.patch<ProjectTask>(`${this.apiUrl}/${id}/status`, { status });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
