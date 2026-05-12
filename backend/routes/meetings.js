const express = require('express');
const axios = require('axios');
const db = require('../db');
const requireAuth = require('../middleware/auth');
const {
  TOKEN_REFRESH_BUFFER_MS,
  MS_TOKEN_ENDPOINT,
  MS_GRAPH_CALENDAR_VIEW_URL,
  DEFAULT_DAYS_RANGE,
  DEFAULT_STATS_DAYS,
  MIN_DAYS,
  MAX_DAYS,
  MAX_MEETINGS_PER_REQUEST,
  MAX_STATS_ITEMS,
  OAUTH_SCOPES,
} = require('../constants');

const router = express.Router();

/**
 * Get a valid access token for the user.
 * Refreshes the token if it's about to expire.
 */
async function getValidToken(userId) {
  const { rows } = await db.query(
    'SELECT access_token, refresh_token, token_expiry FROM users WHERE id = $1',
    [userId]
  );

  if (!rows.length) {
    throw new Error(`User ${userId} not found in database`);
  }

  let { access_token, refresh_token, token_expiry } = rows[0];

  // Check if token needs refreshing (expires within buffer window)
  const expiresAt = new Date(token_expiry);
  const refreshThreshold = new Date(Date.now() + TOKEN_REFRESH_BUFFER_MS);

  if (expiresAt < refreshThreshold) {
    access_token = await refreshAccessToken(userId, refresh_token);
  }

  return access_token;
}

/**
 * Refresh the user's Microsoft access token.
 */
async function refreshAccessToken(userId, refresh_token) {
  try {
    const response = await axios.post(
      MS_TOKEN_ENDPOINT,
      new URLSearchParams({
        client_id: process.env.MICROSOFT_CLIENT_ID,
        client_secret: process.env.MICROSOFT_CLIENT_SECRET,
        refresh_token,
        grant_type: 'refresh_token',
        scope: OAUTH_SCOPES,
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    const { access_token, expires_in } = response.data;
    const newExpiry = new Date(Date.now() + expires_in * 1000);

    // Save the new token
    await db.query(
      'UPDATE users SET access_token = $1, token_expiry = $2 WHERE id = $3',
      [access_token, newExpiry, userId]
    );

    return access_token;
  } catch (err) {
    throw new Error(`Failed to refresh token for user ${userId}`);
  }
}

/**
 * Validate and normalize the days query parameter.
 */
function validateDaysParam(daysParam, defaultValue) {
  const days = parseInt(daysParam);

  if (
    !Number.isInteger(days) ||
    days < MIN_DAYS ||
    days > MAX_DAYS
  ) {
    return defaultValue;
  }

  return days;
}

/**
 * GET /meetings
 * Fetch user's calendar meetings for a given date range
 */
router.get('/', requireAuth, async (req, res) => {
  try {
    // Validate and normalize days parameter
    const days = validateDaysParam(req.query.days, DEFAULT_DAYS_RANGE);
    const includePast = req.query.includePast === 'true';

    // Get valid access token (refreshes if needed)
    const token = await getValidToken(req.user.userId);

    // Calculate date range
    const now = new Date();
    let start = new Date(now);
    let end = new Date(now);

    if (includePast) {
      // Include past meetings: go back and forward
      start.setDate(start.getDate() - days);
      end.setDate(end.getDate() + days);
    } else {
      // Future meetings only: from today onwards
      start.setHours(0, 0, 0, 0);
      end.setDate(end.getDate() + days);
    }

    // Build Graph API URL
    const url =
      `${MS_GRAPH_CALENDAR_VIEW_URL}` +
      `?startDateTime=${start.toISOString()}` +
      `&endDateTime=${end.toISOString()}` +
      `&$select=subject,start,end,isOnlineMeeting,onlineMeeting,onlineMeetingUrl,location,organizer,attendees,bodyPreview` +
      `&$orderby=start/dateTime` +
      `&$top=${MAX_MEETINGS_PER_REQUEST}`;

    // Fetch from Microsoft Graph
    const graphRes = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const meetings = graphRes.data.value || [];
    res.json({ meetings, count: meetings.length });
  } catch (err) {
    res
      .status(err.response?.status || 500)
      .json({
        error:
          err.response?.data?.error?.message || err.message || 'Failed to fetch meetings',
      });
  }
});

/**
 * GET /meetings/stats
 * Fetch calendar statistics (total, upcoming, teams meetings, hours)
 */
router.get('/stats', requireAuth, async (req, res) => {
  try {
    // Validate and normalize days parameter
    const days = validateDaysParam(req.query.days, DEFAULT_STATS_DAYS);
    const includePast = req.query.includePast === 'true';

    // Get valid access token (refreshes if needed)
    const token = await getValidToken(req.user.userId);

    // Calculate date range
    const now = new Date();
    let start = new Date(now);
    let end = new Date(now);

    if (includePast) {
      // Include past: go back and forward
      start.setDate(start.getDate() - days);
      end.setDate(end.getDate() + days);
    } else {
      // Future only: from today onwards
      start.setHours(0, 0, 0, 0);
      end.setDate(end.getDate() + days);
    }

    // Build Graph API URL
    const url =
      `${MS_GRAPH_CALENDAR_VIEW_URL}` +
      `?startDateTime=${start.toISOString()}` +
      `&endDateTime=${end.toISOString()}` +
      `&$select=subject,start,end,isOnlineMeeting` +
      `&$top=${MAX_STATS_ITEMS}`;

    // Fetch from Microsoft Graph
    const graphRes = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const events = graphRes.data.value || [];
    const upcoming = events.filter(
      (e) => new Date(e.start.dateTime) > now
    ).length;
    const teams = events.filter((e) => e.isOnlineMeeting).length;
    const totalMin = events.reduce(
      (sum, e) =>
        sum +
        (new Date(e.end.dateTime) - new Date(e.start.dateTime)) / 60000,
      0
    );

    res.json({
      total: events.length,
      upcoming,
      teams,
      hours: (totalMin / 60).toFixed(1),
    });
  } catch (err) {
    res
      .status(err.response?.status || 500)
      .json({
        error:
          err.response?.data?.error?.message || err.message || 'Failed to fetch stats',
      });
  }
});

module.exports = router;