import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SecurityTokenStore {
  private readonly currentToken = signal<string | null>(null);

  readonly token = this.currentToken.asReadonly();

  setToken(token: string): void {
    this.currentToken.set(token);
  }

  clear(): void {
    this.currentToken.set(null);
  }
}
