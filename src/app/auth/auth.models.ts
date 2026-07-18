export type MembershipRole = 'ADMIN' | 'TEAM_MEMBER' | 'CLIENT';

export interface AuthUser {
  userId: string;
  email: string;
  displayName: string;
  organizationId: string;
  clientId: string | null;
  organizationName: string;
  organizationSlug: string;
  role: MembershipRole;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface CsrfResponse {
  headerName: string;
  token: string;
}
