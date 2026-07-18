import { Injectable, computed, signal } from '@angular/core';

import { AuthUser } from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthState {
  private readonly currentUser = signal<AuthUser | null>(null);

  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly canManage = computed(() => {
    const role = this.currentUser()?.role;
    return role === 'ADMIN' || role === 'TEAM_MEMBER';
  });
  readonly canDelete = computed(() => this.currentUser()?.role === 'ADMIN');
  readonly roleLabel = computed(() => {
    const role = this.currentUser()?.role;
    if (role === 'ADMIN') {
      return 'Admin';
    }
    if (role === 'TEAM_MEMBER') {
      return 'Team member';
    }
    return role === 'CLIENT' ? 'Client' : '';
  });

  setUser(user: AuthUser): void {
    this.currentUser.set(user);
  }

  clear(): void {
    this.currentUser.set(null);
  }
}
