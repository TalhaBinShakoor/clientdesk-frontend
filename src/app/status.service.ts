import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from './api.config';

export interface BackendStatus {
  timestamp: string;
  status: string;
  service: string;
}

@Injectable({
  providedIn: 'root',
})
export class StatusService {
  private readonly http = inject(HttpClient);

  getStatus(): Observable<BackendStatus> {
    return this.http.get<BackendStatus>(`${API_BASE_URL}/status`);
  }
}
