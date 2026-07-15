import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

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
  private readonly apiUrl = 'http://localhost:8080/api/request-attachments';

  findForWorkRequest(workRequestId: string): Observable<RequestAttachment[]> {
    const params = new HttpParams().set('workRequestId', workRequestId);

    return this.http.get<RequestAttachment[]>(this.apiUrl, { params });
  }

  upload(workRequestId: string, file: File, uploadedBy: string | null): Observable<RequestAttachment> {
    let params = new HttpParams().set('workRequestId', workRequestId);
    const formData = new FormData();

    formData.append('file', file);

    if (uploadedBy?.trim()) {
      params = params.set('uploadedBy', uploadedBy.trim());
    }

    return this.http.post<RequestAttachment>(this.apiUrl, formData, { params });
  }

  downloadUrl(id: string): string {
    return `${this.apiUrl}/${id}/download`;
  }
}
