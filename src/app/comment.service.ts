import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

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
  authorName: string;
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
  private readonly apiUrl = 'http://localhost:8080/api/comments';

  findAll(filters: CommentFilters): Observable<Comment[]> {
    let params = new HttpParams();

    if (filters.workRequestId) {
      params = params.set('workRequestId', filters.workRequestId);
    }

    if (filters.projectTaskId) {
      params = params.set('projectTaskId', filters.projectTaskId);
    }

    return this.http.get<Comment[]>(this.apiUrl, { params });
  }

  create(request: CommentCreateRequest): Observable<Comment> {
    return this.http.post<Comment>(this.apiUrl, request);
  }
}
