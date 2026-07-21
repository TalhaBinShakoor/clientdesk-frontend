import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'app-login-page',
  imports: [FormsModule],
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss',
})
export class LoginPage {
  protected readonly email = signal('admin@clientdesk.test');
  protected readonly password = signal('');
  protected readonly isSubmitting = signal(false);
  protected readonly error = signal<string | null>(null);

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected selectDemoAccount(email: string): void {
    this.email.set(email);
    this.error.set(null);
  }

  protected login(): void {
    const email = this.email().trim();
    const password = this.password();

    if (!email || !password) {
      this.error.set('Email and password are required.');
      return;
    }

    this.isSubmitting.set(true);
    this.error.set(null);
    this.authService.login({ email, password }).subscribe({
      next: () => {
        const requestedUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const returnUrl = requestedUrl?.startsWith('/') && !requestedUrl.startsWith('//')
          ? requestedUrl
          : '/';
        void this.router.navigateByUrl(returnUrl);
      },
      error: (response: HttpErrorResponse) => {
        const message = response.status === 401
          ? 'Email or password is incorrect.'
          : response.status === 429
            ? 'Too many login attempts. Try again later.'
            : 'Sign in could not be completed.';
        this.error.set(message);
        this.isSubmitting.set(false);
      },
    });
  }
}
