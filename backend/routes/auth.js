const express = require('express');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const db = require('../db');
const {
  OAUTH_SCOPES,
  MS_TOKEN_ENDPOINT,
  MS_GRAPH_ME_URL,
} = require('../constants');
require('dotenv').config();

const router = express.Router();

const {
  MICROSOFT_CLIENT_ID,
  MICROSOFT_CLIENT_SECRET,
  REDIRECT_URI,
  JWT_SECRET,
  CLIENT_URL,
} = process.env;


router.get('/login', (req, res) => {
  const params = new URLSearchParams({
    client_id: MICROSOFT_CLIENT_ID,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    response_mode: 'query',
    scope: OAUTH_SCOPES,
    state: Math.random().toString(36).substring(2),
  });

  const url = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?${params}`;
  res.redirect(url);
});

router.get('/callback', async (req, res) => {
  const { code, error, error_description } = req.query;

  if (error) {
    return res.redirect(
      `${CLIENT_URL}?error=${encodeURIComponent(error_description || error)}`
    );
  }

  try {
    // Exchange authorization code for tokens
    const tokenRes = await axios.post(
      MS_TOKEN_ENDPOINT,
      new URLSearchParams({
        client_id: MICROSOFT_CLIENT_ID,
        client_secret: MICROSOFT_CLIENT_SECRET,
        code,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
        scope: OAUTH_SCOPES,
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    const { access_token, refresh_token, expires_in } = tokenRes.data;

    // Get user info from Microsoft Graph
    const userRes = await axios.get(MS_GRAPH_ME_URL, {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    const { id, displayName, mail, userPrincipalName } = userRes.data;
    const email = mail || userPrincipalName;
    const tokenExpiry = new Date(Date.now() + expires_in * 1000);

    // Save or update user in database
    const { rows } = await db.query(
      `INSERT INTO users (ms_id, email, name, access_token, refresh_token, token_expiry)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (ms_id) DO UPDATE
       SET email=$2, name=$3, access_token=$4, refresh_token=$5, token_expiry=$6
       RETURNING id, ms_id, email, name`,
      [id, email, displayName, access_token, refresh_token, tokenExpiry]
    );

    const user = rows[0];

    // Create app JWT token
    const appToken = jwt.sign(
      {
        userId: user.id,
        msId: user.ms_id,
        email: user.email,
        name: user.name,
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.redirect(`${CLIENT_URL}/dashboard?token=${appToken}`);
  } catch (err) {
    const errorStatus = err.response?.status || 500;
    const errorCode = err.response?.data?.error?.code || 'UNKNOWN';

    // Don't log sensitive data in production
    if (process.env.NODE_ENV === 'development') {
      console.error(`OAuth callback failed: [${errorStatus}] ${errorCode}`);
    }

    // Show user-friendly error message
    const userMessage =
      errorStatus === 400
        ? 'Invalid login request. Please try again.'
        : errorStatus === 403
          ? 'Access denied. Check your Microsoft account permissions.'
          : 'Login failed. Please try again later.';

    res.redirect(
      `${CLIENT_URL}?error=${encodeURIComponent(userMessage)}`
    );
  }
});

router.get('/me', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const token = authHeader.split(' ')[1];
    const user = jwt.verify(token, JWT_SECRET);
    res.json({ user });
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

router.post('/logout', (req, res) => {
  res.json({ success: true });
});

module.exports = router;