import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { API_BASE_URL } from './api.config';
import { ApiPage } from './api-page';

export interface Comment {
  id: string;
  workRequestId: string | null;
  projectTaskId: string | null;
  workRequestTitle: string | null;
  projectTaskTitle: string | null;
  authorName: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommentCreateRequest {
  workRequestId: string | null;
  projectTaskId: string | null;
  body: string;
}

export interface CommentFilters {
  workRequestId?: string;
  projectTaskId?: string;
}

@Injectable({
  providedIn: 'root',
})
export class CommentService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/comments`;

  findAll(filters: CommentFilters): Observable<Comment[]> {
    let params = new HttpParams();

    if (filters.workRequestId) {
      params = params.set('workRequestId', filters.workRequestId);
    }

    if (filters.projectTaskId) {
      params = params.set('projectTaskId', filters.projectTaskId);
    }

    return this.http
      .get<ApiPage<Comment>>(this.apiUrl, { params })
      .pipe(map((page) => page.content));
  }

  create(request: CommentCreateRequest): Observable<Comment> {
    return this.http.post<Comment>(this.apiUrl, request);
  }
}
