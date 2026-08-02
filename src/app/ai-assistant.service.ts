import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from './api.config';

export interface AiAssistantResponse {
  content: string;
  source: AiAssistantSource;
}

export type AiAssistantSource = 'OPENAI' | 'LOCAL_FALLBACK';
export type DraftClientReplyTone = 'professional' | 'friendly';

@Injectable({
  providedIn: 'root',
})
export class AiAssistantService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/ai-assistant`;

  summarizeRequestThread(workRequestId: string): Observable<AiAssistantResponse> {
    return this.http.get<AiAssistantResponse>(
      `${this.apiUrl}/work-requests/${workRequestId}/summary`,
    );
  }

  draftClientReply(
    workRequestId: string,
    tone: DraftClientReplyTone,
  ): Observable<AiAssistantResponse> {
    return this.http.post<AiAssistantResponse>(
      `${this.apiUrl}/work-requests/${workRequestId}/draft-reply`,
      { tone },
    );
  }
}
