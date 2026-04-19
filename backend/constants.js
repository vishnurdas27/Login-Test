/**
 * Backend configuration constants
 * Centralize magic numbers, timeouts, and repeated strings
 */

// Microsoft OAuth scopes
const OAUTH_SCOPES = [
  'openid',
  'profile',
  'email',
  'offline_access',
  'User.Read',
  'Calendars.Read',
  'OnlineMeetings.Read',
].join(' ');

// Token refresh timing
const TOKEN_REFRESH_BUFFER_MS = 5 * 60 * 1000; // 5 minutes before expiry
const MS_TOKEN_ENDPOINT = 'https://login.microsoftonline.com/common/oauth2/v2.0/token';
const MS_GRAPH_ME_URL = 'https://graph.microsoft.com/v1.0/me';
const MS_GRAPH_CALENDAR_VIEW_URL = 'https://graph.microsoft.com/v1.0/me/calendarView';

// API query defaults and limits
const DEFAULT_DAYS_RANGE = 7;
const DEFAULT_STATS_DAYS = 30;
const MAX_DAYS = 90;
const MIN_DAYS = 1;
const MAX_MEETINGS_PER_REQUEST = 50;
const MAX_STATS_ITEMS = 100;

// HTTP request config
const GRAPH_API_TIMEOUT_MS = 10000;

module.exports = {
  OAUTH_SCOPES,
  TOKEN_REFRESH_BUFFER_MS,
  MS_TOKEN_ENDPOINT,
  MS_GRAPH_ME_URL,
  MS_GRAPH_CALENDAR_VIEW_URL,
  DEFAULT_DAYS_RANGE,
  DEFAULT_STATS_DAYS,
  MAX_DAYS,
  MIN_DAYS,
  MAX_MEETINGS_PER_REQUEST,
  MAX_STATS_ITEMS,
  GRAPH_API_TIMEOUT_MS,
};
