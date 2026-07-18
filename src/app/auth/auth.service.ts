import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, finalize, map, of, switchMap, tap } from 'rxjs';

import { API_BASE_URL } from './auth.interceptor';
import { AuthUser, CsrfResponse, LoginCredentials } from './auth.models';
import { AuthState } from './auth-state.service';
import { SecurityTokenStore } from './security-token.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly authState = inject(AuthState);
  private readonly tokenStore = inject(SecurityTokenStore);

  initialize(): Observable<void> {
    return this.refreshCsrfToken().pipe(
      switchMap(() => this.http.get<AuthUser>(`${API_BASE_URL}/auth/me`)),
      tap((user) => this.authState.setUser(user)),
      catchError(() => {
        this.authState.clear();
        return of(null);
      }),
      map(() => undefined),
    );
  }

  login(credentials: LoginCredentials): Observable<AuthUser> {
    return this.refreshCsrfToken().pipe(
      switchMap(() => this.http.post<AuthUser>(`${API_BASE_URL}/auth/login`, credentials)),
      tap((user) => this.authState.setUser(user)),
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${API_BASE_URL}/auth/logout`, {}).pipe(
      finalize(() => {
        this.authState.clear();
        this.tokenStore.clear();
      }),
    );
  }

  private refreshCsrfToken(): Observable<CsrfResponse> {
    return this.http.get<CsrfResponse>(`${API_BASE_URL}/auth/csrf`).pipe(
      tap((response) => this.tokenStore.setToken(response.token)),
    );
  }
}
