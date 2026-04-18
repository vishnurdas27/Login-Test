const express    = require('express');
const axios      = require('axios');
const db         = require('../db');
const requireAuth = require('../middleware/auth');

const router = express.Router();

async function getValidToken(userId) {
  const { rows } = await db.query(
    'SELECT access_token, refresh_token, token_expiry FROM users WHERE id = $1',
    [userId]
  );
  if (!rows.length) throw new Error('User not found');

  let { access_token, refresh_token, token_expiry } = rows[0];

  if (new Date(token_expiry) < new Date(Date.now() + 5 * 60 * 1000)) {
    console.log('Token expiring soon, refreshing...');
    try {
      const tokenRes = await axios.post(
        `https://login.microsoftonline.com/common/oauth2/v2.0/token`,
        new URLSearchParams({
          client_id:     process.env.MICROSOFT_CLIENT_ID,
          client_secret: process.env.MICROSOFT_CLIENT_SECRET,
          refresh_token,
          grant_type:    'refresh_token',
          scope:         'openid profile email offline_access User.Read Calendars.Read OnlineMeetings.Read',
        }),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
      );

      access_token = tokenRes.data.access_token;
      const newExpiry = new Date(Date.now() + tokenRes.data.expires_in * 1000);

      await db.query(
        'UPDATE users SET access_token=$1, token_expiry=$2 WHERE id=$3',
        [access_token, newExpiry, userId]
      );
      console.log('✓ Token refreshed successfully');
    } catch (err) {
      console.error('Token refresh error:', err.response?.data || err.message);
      throw err;
    }
  }

  return access_token;
}

router.get('/', requireAuth, async (req, res) => {
  const days = parseInt(req.query.days) || 7;

  try {
    const token = await getValidToken(req.user.userId);

    const now   = new Date();
    const start = new Date(now); start.setDate(start.getDate() - Math.floor(days / 2));
    const end   = new Date(now); end.setDate(end.getDate() + Math.ceil(days / 2));

    const url = `https://graph.microsoft.com/v1.0/me/calendarView` +
      `?startDateTime=${start.toISOString()}` +
      `&endDateTime=${end.toISOString()}` +
      `&$select=subject,start,end,isOnlineMeeting,onlineMeeting,onlineMeetingUrl,location,organizer,attendees,bodyPreview` +
      `&$orderby=start/dateTime` +
      `&$top=50`;

    console.log('Calling Graph API:', url);
    console.log('Token preview:', token.substring(0, 20) + '...');
    const graphRes = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const meetings = graphRes.data.value || [];
    console.log(`✓ Retrieved ${meetings.length} meetings`);
    res.json({ meetings, count: meetings.length });
  } catch (err) {
    console.error('=== Graph API error ===');
    console.error('Status:', err.response?.status);
    console.error('Headers:', err.response?.headers);
    console.error('Raw response text:', err.response?.data);
    console.error('Error object:', err.response?.data?.error);
    console.error('Full error message:', err.message);
    res.status(err.response?.status || 500).json({ error: err.response?.data?.error?.message || err.message });
  }
});

router.get('/stats', requireAuth, async (req, res) => {
  const days = parseInt(req.query.days) || 30;

  try {
    const token = await getValidToken(req.user.userId);

    const now   = new Date();
    const start = new Date(now); start.setDate(start.getDate() - days);
    const end   = new Date(now); end.setDate(end.getDate() + days);

    const url = `https://graph.microsoft.com/v1.0/me/calendarView` +
      `?startDateTime=${start.toISOString()}` +
      `&endDateTime=${end.toISOString()}` +
      `&$select=subject,start,end,isOnlineMeeting` +
      `&$top=100`;

    console.log('Calling Graph API /stats:', url);
    const graphRes = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const events   = graphRes.data.value || [];
    const upcoming = events.filter(e => new Date(e.start.dateTime) > now).length;
    const teams    = events.filter(e => e.isOnlineMeeting).length;
    const totalMin = events.reduce((sum, e) =>
      sum + (new Date(e.end.dateTime) - new Date(e.start.dateTime)) / 60000, 0);

    res.json({
      total:    events.length,
      upcoming,
      teams,
      hours: (totalMin / 60).toFixed(1),
    });
  } catch (err) {
    console.error('=== Graph API /stats error ===');
    console.error('Status:', err.response?.status);
    console.error('Error code:', err.response?.data?.error?.code);
    console.error('Error message:', err.response?.data?.error?.message);
    console.error('Full error:', err.response?.data || err.message);
    res.status(err.response?.status || 500).json({ error: err.response?.data?.error?.message || err.message });
  }
});

// Comprehensive diagnostic endpoint
router.get('/test-permissions', requireAuth, async (req, res) => {
  try {
    const token = await getValidToken(req.user.userId);

    console.log('\n========== COMPREHENSIVE API TEST ==========');
    const results = {};

    // Test 1: /me (basic user info)
    try {
      const meRes = await axios.get('https://graph.microsoft.com/v1.0/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      results.me = { status: 200, data: meRes.data };
      console.log('✓ GET /me works');
      console.log('  User:', meRes.data.displayName, meRes.data.userPrincipalName);
    } catch (e) {
      results.me = { status: e.response?.status, error: e.message };
      console.log('✗ GET /me failed:', e.response?.status);
    }

    // Test 2: /me/calendars (list all calendars)
    try {
      const calsRes = await axios.get('https://graph.microsoft.com/v1.0/me/calendars', {
        headers: { Authorization: `Bearer ${token}` },
      });
      results.calendars = { 
        status: 200, 
        count: calsRes.data.value?.length || 0,
        data: calsRes.data.value 
      };
      console.log('✓ GET /me/calendars works - Found', calsRes.data.value?.length || 0, 'calendars');
      if (calsRes.data.value?.length > 0) {
        for (let i = 0; i < calsRes.data.value.length; i++) {
          const cal = calsRes.data.value[i];
          console.log(`\n  📅 Calendar ${i + 1}: ${cal.name}`);
          console.log(`    ID: ${cal.id}`);
          console.log(`    Owner: ${cal.owner?.emailAddress?.address || 'You (owner)'}`);
          console.log(`    Color: ${cal.hexColor || 'default'}`);
          console.log(`    Editable: ${cal.canEdit}`);
          console.log(`    Default: ${cal.isDefaultCalendar || false}`);
          
          // Get events from this calendar
          try {
            const now = new Date();
            const start = new Date(now);
            start.setDate(start.getDate() - 7);
            const end = new Date(now);
            end.setDate(end.getDate() + 7);

            const eventsRes = await axios.get(
              `https://graph.microsoft.com/v1.0/me/calendars/${cal.id}/calendarView?startDateTime=${start.toISOString()}&endDateTime=${end.toISOString()}`,
              { headers: { Authorization: `Bearer ${token}` } }
            );
            console.log(`    📅 Events (7 days): ${eventsRes.data.value?.length || 0}`);
            if (eventsRes.data.value?.length > 0) {
              eventsRes.data.value.slice(0, 5).forEach((evt, j) => {
                const sTime = new Date(evt.start.dateTime).toLocaleString();
                const eTime = new Date(evt.end.dateTime).toLocaleString();
                console.log(`      ${j + 1}. ${evt.subject}`);
                console.log(`         📍 ${sTime} - ${eTime}`);
                if (evt.isOnlineMeeting) console.log(`         🔗 Online Meeting`);
              });
            }
          } catch (evtErr) {
            console.log(`    ⚠️ Could not fetch events: ${evtErr.response?.status}`);
          }
        }
      }
    } catch (e) {
      results.calendars = { status: e.response?.status, error: e.message };
      console.log('✗ GET /me/calendars failed:', e.response?.status, e.response?.data?.error?.code);
    }

    // Test 3: /me/calendar (default calendar)
    try {
      const defaultCalRes = await axios.get('https://graph.microsoft.com/v1.0/me/calendar', {
        headers: { Authorization: `Bearer ${token}` },
      });
      results.defaultCalendar = { status: 200, data: defaultCalRes.data };
      console.log('✓ GET /me/calendar works');
      console.log('  Default calendar:', defaultCalRes.data.name);
    } catch (e) {
      results.defaultCalendar = { status: e.response?.status, error: e.message };
      console.log('✗ GET /me/calendar failed:', e.response?.status);
    }

    // Test 4: /me/events (simple events list)
    try {
      const eventsRes = await axios.get('https://graph.microsoft.com/v1.0/me/events', {
        headers: { Authorization: `Bearer ${token}` },
      });
      results.events = { 
        status: 200, 
        count: eventsRes.data.value?.length || 0,
        data: eventsRes.data.value?.slice(0, 3) 
      };
      console.log('✓ GET /me/events works - Found', eventsRes.data.value?.length || 0, 'events');
      if (eventsRes.data.value?.length > 0) {
        eventsRes.data.value.slice(0, 3).forEach((event, i) => {
          console.log(`  ${i + 1}. ${event.subject}`);
        });
      }
    } catch (e) {
      results.events = { status: e.response?.status, error: e.message };
      console.log('✗ GET /me/events failed:', e.response?.status);
    }

    // Test 5: /me/calendarView with date range
    try {
      const now = new Date();
      const start = new Date(now);
      start.setDate(start.getDate() - 7);
      const end = new Date(now);
      end.setDate(end.getDate() + 7);

      const calViewRes = await axios.get(
        `https://graph.microsoft.com/v1.0/me/calendarView?startDateTime=${start.toISOString()}&endDateTime=${end.toISOString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      results.calendarView = { 
        status: 200, 
        count: calViewRes.data.value?.length || 0,
        data: calViewRes.data.value?.slice(0, 3)
      };
      console.log('✓ GET /me/calendarView works - Found', calViewRes.data.value?.length || 0, 'meetings');
    } catch (e) {
      results.calendarView = { status: e.response?.status, error: e.message };
      console.log('✗ GET /me/calendarView failed:', e.response?.status, e.response?.data?.error?.code);
    }

    // Test 6: /me/mailboxSettings
    try {
      const settingsRes = await axios.get('https://graph.microsoft.com/v1.0/me/mailboxSettings', {
        headers: { Authorization: `Bearer ${token}` },
      });
      results.mailboxSettings = { status: 200, data: settingsRes.data };
      console.log('\n✓ GET /me/mailboxSettings works');
      console.log(`  Timezone: ${settingsRes.data.timeZone}`);
      console.log(`  Language: ${settingsRes.data.locale}`);
      if (settingsRes.data.workingHours) {
        console.log(`  Working Hours: ${settingsRes.data.workingHours.daysOfWeek.join(', ')}`);
      }
    } catch (e) {
      results.mailboxSettings = { status: e.response?.status, error: e.message };
      console.log('✗ GET /me/mailboxSettings failed:', e.response?.status);
    }

    // Test 7: Check token scopes by decoding JWT
    try {
      const parts = token.split('.');
      const decoded = JSON.parse(Buffer.from(parts[1], 'base64').toString());
      console.log('\n========== TOKEN DETAILS ==========');
      console.log('Scopes:', decoded.scp || 'N/A');
      console.log('Audience:', decoded.aud);
      console.log('App ID:', decoded.appid);
      console.log('User ID:', decoded.oid);
      console.log('Issued:', new Date(decoded.iat * 1000).toLocaleString());
      console.log('Expires:', new Date(decoded.exp * 1000).toLocaleString());
      results.tokenInfo = { scopes: decoded.scp, aud: decoded.aud, appid: decoded.appid };
    } catch (e) {
      console.log('Could not decode token:', e.message);
    }

    console.log('===========================================\n');
    res.json({ message: 'Check backend console for detailed calendar information', results });
  } catch (err) {
    console.error('Test error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;