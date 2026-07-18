import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { AuthState } from './auth-state.service';
import { SecurityTokenStore } from './security-token.service';

export const API_BASE_URL = 'http://localhost:8080/api';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(API_BASE_URL)) {
    return next(request);
  }

  const tokenStore = inject(SecurityTokenStore);
  const authState = inject(AuthState);
  const token = tokenStore.token();
  const securedRequest = !SAFE_METHODS.has(request.method) && token
    ? request.clone({
        withCredentials: true,
        setHeaders: { 'X-XSRF-TOKEN': token },
      })
    : request.clone({ withCredentials: true });

  return next(securedRequest).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        authState.clear();
      }
      return throwError(() => error);
    }),
  );
};
