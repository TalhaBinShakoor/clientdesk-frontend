import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface AiAssistantResponse {
  content: string;
}

export type DraftClientReplyTone = 'professional' | 'friendly';

@Injectable({
  providedIn: 'root',
})
export class AiAssistantService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/ai-assistant';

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
