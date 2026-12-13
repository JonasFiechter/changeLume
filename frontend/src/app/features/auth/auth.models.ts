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

export type ProviderIconKey =
  | 'keycloak'
  | 'google'
  | 'gitlab'
  | 'github'
  | 'entra'
  | 'okta'
  | 'custom'
  | 'firebase';

export interface SsoProviderInfo {
  key: ProviderIconKey | string;
  displayName: string;
  type: 'oidc' | 'github';
}

export interface ExternalProviderInfo {
  key: ProviderIconKey | string;
  displayName: string;
}

export interface AuthProvidersConfig {
  passwordLogin: boolean;
  selfRegistration: boolean;
  ssoProviders: SsoProviderInfo[];
  externalProviders: ExternalProviderInfo[];
}

export interface AuthSuccessResponse {
  status: 'authenticated';
  user: UserProfile;
  csrfToken: string;
}

export interface EmailVerificationRequiredResponse {
  status: 'verification_required';
  email: string;
  maskedEmail: string;
  expiresInSeconds: number;
}

export type LoginResponse = AuthSuccessResponse | EmailVerificationRequiredResponse;
export type RegisterResponse = AuthSuccessResponse | EmailVerificationRequiredResponse;

export interface OtpSentResponse {
  status: 'otp_sent';
  maskedEmail: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
}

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

export type OtpPurpose = 'verify_email';

export interface OtpRequestPayload {
  email: string;
  purpose: OtpPurpose;
}

export interface OtpVerifyPayload {
  email: string;
  code: string;
  purpose: OtpPurpose;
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
