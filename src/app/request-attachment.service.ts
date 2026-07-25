import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { API_BASE_URL } from './api.config';
import { ApiPage } from './api-page';

export interface RequestAttachment {
  id: string;
  workRequestId: string;
  originalFileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedBy: string | null;
  createdAt: string;
}

@Injectable({
  providedIn: 'root',
})
export class RequestAttachmentService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/request-attachments`;

  findForWorkRequest(workRequestId: string): Observable<RequestAttachment[]> {
    const params = new HttpParams().set('workRequestId', workRequestId);

    return this.http
      .get<ApiPage<RequestAttachment>>(this.apiUrl, { params })
      .pipe(map((page) => page.content));
  }

  upload(workRequestId: string, file: File): Observable<RequestAttachment> {
    const params = new HttpParams().set('workRequestId', workRequestId);
    const formData = new FormData();

    formData.append('file', file);

    return this.http.post<RequestAttachment>(this.apiUrl, formData, { params });
  }

  downloadUrl(id: string): string {
    return `${this.apiUrl}/${id}/download`;
  }
}
