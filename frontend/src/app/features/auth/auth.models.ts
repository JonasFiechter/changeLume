export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  role: string;
  ssoEnforced: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  isVerified: boolean;
  linkedProviders: string[];
  organization: OrganizationSummary | null;
  authMethods: string[];
}

export interface AuthSuccessResponse {
  status: 'authenticated';
  user: UserProfile;
}

export type LoginResponse = AuthSuccessResponse;
export type RegisterResponse = AuthSuccessResponse;

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  fullName: string;
  organizationName: string;
  password: string;
}

export interface SessionItem {
  id: string;
  authMethod: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  isCurrent: boolean;
}
