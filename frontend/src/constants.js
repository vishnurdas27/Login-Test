/**
 * Shared constants for the application
 * Centralize magic numbers, keys, and configuration values
 */

// LocalStorage and authentication
export const TOKEN_KEY = 'ms_token';
export const TOKEN_TIMEOUT_MS = 5000;

// API defaults
export const DEFAULT_DAYS_RANGE = 7;
export const DEFAULT_STATS_DAYS = 30;
export const MAX_MEETINGS_PER_REQUEST = 50;
export const MAX_STATS_ITEMS_PER_REQUEST = 100;

// Token refresh buffer (refresh 5 minutes before expiry)
export const TOKEN_REFRESH_BUFFER_MS = 5 * 60 * 1000;

// Date range limits for validation
export const MIN_DAYS = 1;
export const MAX_DAYS = 90;

// UI constants
export const AVATAR_NAME_LENGTH = 2;
