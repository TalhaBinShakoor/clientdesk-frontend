import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_BASE_URL } from '../api.config';
import { AuthState } from './auth-state.service';
import { authInterceptor } from './auth.interceptor';
import { SecurityTokenStore } from './security-token.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let authState: AuthState;
  let tokenStore: SecurityTokenStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    authState = TestBed.inject(AuthState);
    tokenStore = TestBed.inject(SecurityTokenStore);
  });

  afterEach(() => httpTesting.verify());

  it('sends session credentials to the backend API', () => {
    http.get(`${API_BASE_URL}/clients`).subscribe();

    const request = httpTesting.expectOne(`${API_BASE_URL}/clients`);
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.has('X-XSRF-TOKEN')).toBe(false);
    request.flush([]);
  });

  it('adds the CSRF token to state-changing requests', () => {
    tokenStore.setToken('csrf-token');
    http.post(`${API_BASE_URL}/comments`, { body: 'Hello' }).subscribe();

    const request = httpTesting.expectOne(`${API_BASE_URL}/comments`);
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('csrf-token');
    request.flush({});
  });

  it('clears authentication after an unauthorized response', () => {
    authState.setUser({
      userId: 'user-id',
      email: 'admin@clientdesk.test',
      displayName: 'Alex Morgan',
      organizationId: 'organization-id',
      clientId: null,
      organizationName: 'ClientDesk Demo Workspace',
      organizationSlug: 'clientdesk-demo',
      role: 'ADMIN',
    });

    http.get(`${API_BASE_URL}/clients`).subscribe({ error: () => undefined });
    httpTesting.expectOne(`${API_BASE_URL}/clients`).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });

    expect(authState.user()).toBeNull();
  });
});
