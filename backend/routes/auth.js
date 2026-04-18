const express = require('express');
const axios   = require('axios');
const jwt     = require('jsonwebtoken');
const db      = require('../db');
require('dotenv').config();

const router = express.Router();

const {
  MICROSOFT_CLIENT_ID,
  MICROSOFT_CLIENT_SECRET,
  MICROSOFT_TENANT_ID,
  REDIRECT_URI,
  JWT_SECRET,
  CLIENT_URL,
} = process.env;

const SCOPES = [
  'openid', 'profile', 'email', 'offline_access',
  'User.Read', 'Calendars.Read', 'OnlineMeetings.Read',
].join(' ');

// Use the same scopes for token exchange (instead of .default) for consistency
const TOKEN_SCOPES = [
  'openid', 'profile', 'email', 'offline_access',
  'User.Read', 'Calendars.Read', 'OnlineMeetings.Read',
].join(' ');

router.get('/login', (req, res) => {
  const params = new URLSearchParams({
    client_id:     MICROSOFT_CLIENT_ID,
    response_type: 'code',
    redirect_uri:  REDIRECT_URI,
    response_mode: 'query',
    scope:         SCOPES,
    state:         Math.random().toString(36).substring(2),
  });

  const url = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?${params}`;
  res.redirect(url);
});

router.get('/callback', async (req, res) => {
  const { code, error, error_description } = req.query;

  if (error) {
    return res.redirect(`${CLIENT_URL}?error=${encodeURIComponent(error_description || error)}`);
  }

  try {
    console.log('=== Starting OAuth Callback ===');
    console.log('Client ID:', MICROSOFT_CLIENT_ID);
    console.log('Tenant ID:', MICROSOFT_TENANT_ID);
    console.log('Redirect URI:', REDIRECT_URI);
    
    const tokenRes = await axios.post(
      `https://login.microsoftonline.com/common/oauth2/v2.0/token`,
      new URLSearchParams({
        client_id:     MICROSOFT_CLIENT_ID,
        client_secret: MICROSOFT_CLIENT_SECRET,
        code,
        redirect_uri:  REDIRECT_URI,
        grant_type:    'authorization_code',
        scope:         TOKEN_SCOPES,
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    console.log('✓ Token obtained');
    const { access_token, refresh_token, expires_in } = tokenRes.data;

    console.log('Calling Graph API /me with token...');
    const userRes = await axios.get('https://graph.microsoft.com/v1.0/me', {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    console.log('✓ Graph API response:', userRes.data);
    const { id, displayName, mail, userPrincipalName } = userRes.data;
    const email = mail || userPrincipalName;
    const tokenExpiry = new Date(Date.now() + expires_in * 1000);

    const { rows } = await db.query(
      `INSERT INTO users (ms_id, email, name, access_token, refresh_token, token_expiry)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (ms_id) DO UPDATE
       SET email=$2, name=$3, access_token=$4, refresh_token=$5, token_expiry=$6
       RETURNING id, ms_id, email, name`,
      [id, email, displayName, access_token, refresh_token, tokenExpiry]
    );

    const user = rows[0];

    const appToken = jwt.sign(
      { userId: user.id, msId: user.ms_id, email: user.email, name: user.name },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.redirect(`${CLIENT_URL}/dashboard?token=${appToken}`);
  } catch (err) {
    console.error('=== Auth callback error ===');
    console.error('Status:', err.response?.status);
    console.error('Message:', err.message);
    console.error('Response data:', err.response?.data);
    console.error('Full error:', err);
    res.redirect(`${CLIENT_URL}?error=Authentication+failed`);
  }
});

router.get('/me', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    console.log('[/auth/me] ✗ No auth header');
    return res.status(401).json({ error: 'No token' });
  }

  try {
    const token = authHeader.split(' ')[1];
    console.log('[/auth/me] Token:', token.substring(0, 20) + '...');
    const user  = jwt.verify(token, JWT_SECRET);
    console.log('[/auth/me] ✓ Token verified, user:', user.email);
    res.json({ user });
  } catch (err) {
    console.error('[/auth/me] ✗ Token verification failed:', err.message);
    res.status(401).json({ error: 'Invalid token' });
  }
});

router.post('/logout', (req, res) => {
  res.json({ success: true });
});

module.exports = router;