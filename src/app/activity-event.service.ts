import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { API_BASE_URL } from './api.config';
import { ApiPage } from './api-page';

export type ActivityEventType =
  | 'WORK_REQUEST_CREATED'
  | 'WORK_REQUEST_STATUS_CHANGED'
  | 'PROJECT_TASK_CREATED'
  | 'PROJECT_TASK_STATUS_CHANGED'
  | 'COMMENT_ADDED'
  | 'FILE_UPLOADED';

export interface ActivityEvent {
  id: string;
  workRequestId: string;
  projectTaskId: string | null;
  commentId: string | null;
  eventType: ActivityEventType;
  actorName: string | null;
  summary: string;
  createdAt: string;
}

@Injectable({
  providedIn: 'root',
})
export class ActivityEventService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/activity-events`;

  findForWorkRequest(workRequestId: string): Observable<ActivityEvent[]> {
    const params = new HttpParams().set('workRequestId', workRequestId);

    return this.http
      .get<ApiPage<ActivityEvent>>(this.apiUrl, { params })
      .pipe(map((page) => page.content));
  }
}
