export interface ProviderTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
}

export interface NormalizedDailyMetrics {
  date: Date;
  steps?: number;
  distanceMeters?: number;
  calories?: number;
  activeMinutes?: number;
  sleepMinutes?: number;
  deepSleepMinutes?: number;
  lightSleepMinutes?: number;
  remSleepMinutes?: number;
  restingHeartRate?: number;
  avgHeartRate?: number;
  maxHeartRate?: number;
  stress?: number;
  bodyBattery?: number;
  spo2?: number;
  activities?: Array<{
    type: string;
    minutes: number;
    calories?: number;
    distanceMeters?: number;
  }>;
  rawData?: Record<string, unknown>;
}

export interface UserProfile {
  id: string;
  name?: string;
  email?: string;
}

export interface OauthExchangeOptions {
  codeVerifier?: string;
}

export interface HealthProvider {
  readonly name: string;
  configured(): Promise<boolean>;
  getAuthUrl(state: string, redirectUri: string, options?: OauthExchangeOptions): string;
  exchangeCode(code: string, redirectUri: string, options?: OauthExchangeOptions): Promise<ProviderTokens>;
  refreshToken?(tokens: ProviderTokens): Promise<ProviderTokens>;
  fetchDailyMetrics(
    tokens: ProviderTokens,
    startDate: Date,
    endDate: Date
  ): Promise<NormalizedDailyMetrics[]>;
  getUserProfile(tokens: ProviderTokens): Promise<UserProfile>;
}
