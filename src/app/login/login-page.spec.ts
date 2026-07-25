import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { throwError } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { LoginPage } from './login-page';

describe('LoginPage', () => {
  let responseStatus: number;

  beforeEach(async () => {
    responseStatus = 401;

    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        {
          provide: AuthService,
          useValue: {
            login: () => throwError(() => new HttpErrorResponse({ status: responseStatus })),
          },
        },
        {
          provide: Router,
          useValue: { navigateByUrl: vi.fn() },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParamMap: { get: () => null } },
          },
        },
      ],
    }).compileComponents();
  });

  it.each([
    [401, 'Email or password is incorrect.'],
    [429, 'Too many login attempts. Try again later.'],
    [500, 'Sign in could not be completed.'],
  ])('shows the appropriate message for status %s', (status, expectedMessage) => {
    responseStatus = status;
    const fixture = TestBed.createComponent(LoginPage);
    const page = fixture.componentInstance as unknown as {
      email: { set: (value: string) => void };
      password: { set: (value: string) => void };
      login: () => void;
    };

    page.email.set('reviewer@clientdesk.test');
    page.password.set('wrong-password');
    page.login();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(expectedMessage);
  });
});
