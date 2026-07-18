import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { AuthState } from './auth-state.service';
import { authGuard, guestGuard } from './auth.guard';

describe('authentication guards', () => {
  let authState: AuthState;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    authState = TestBed.inject(AuthState);
    router = TestBed.inject(Router);
  });

  it('redirects unauthenticated users to login with a return URL', () => {
    const result = TestBed.runInInjectionContext(() => authGuard(
      {} as ActivatedRouteSnapshot,
      { url: '/clients' } as RouterStateSnapshot,
    ));

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fclients');
  });

  it('allows authenticated users into protected routes', () => {
    setAdminUser();
    const result = TestBed.runInInjectionContext(() => authGuard(
      {} as ActivatedRouteSnapshot,
      { url: '/clients' } as RouterStateSnapshot,
    ));

    expect(result).toBe(true);
  });

  it('keeps authenticated users out of the login route', () => {
    setAdminUser();
    const result = TestBed.runInInjectionContext(() => guestGuard(
      {} as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot,
    ));

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/');
  });

  function setAdminUser(): void {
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
  }
});
