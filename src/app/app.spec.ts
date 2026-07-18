import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { App } from './app';
import { AuthState } from './auth/auth-state.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    TestBed.inject(AuthState).setUser({
      userId: '02020202-0202-0202-0202-020202020201',
      email: 'admin@clientdesk.test',
      displayName: 'Alex Morgan',
      organizationId: '01010101-0101-0101-0101-010101010101',
      clientId: null,
      organizationName: 'ClientDesk Demo Workspace',
      organizationSlug: 'clientdesk-demo',
      role: 'ADMIN',
    });
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render ClientDesk title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent).toContain('ClientDesk');
  });
});
