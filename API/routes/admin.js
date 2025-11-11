const express = require('express');
let keytar;
try {
  keytar = require('keytar');
} catch (err) {
  keytar = null; // will handle absence gracefully
}

const router = express.Router();

const SERVICE = process.env.KEYTAR_SERVICE || 'discordbot_e621';
const ACCOUNT = process.env.KEYTAR_ACCOUNT || 'e621_creds';

// Session-based admin auth middleware. Requires login which sets req.session.isAdmin = true
function adminAuth(req, res, next) {
  if (req && req.session && req.session.isAdmin) return next();
  // redirect to login page
  return res.redirect('/admin/login');
}

// Login routes
router.get('/login', (req, res) => {
  const msg = req.query.msg ? decodeURIComponent(req.query.msg) : null;
  return res.render('login', { msg });
});

// POST /admin/login
router.post('/login', express.urlencoded({ extended: false }), async (req, res) => {
  const { username, password } = req.body || {};
  const adminUser = process.env.ADMIN_USER;
  const adminPassword = process.env.ADMIN_PASSWORD; // plain (not recommended)
  const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH; // bcrypt hash preferred

  if (!adminUser) {
    return res.redirect('/admin/login?msg=' + encodeURIComponent('Admin user not configured (set ADMIN_USER in env)'));
  }

  if (username !== adminUser) return res.redirect('/admin/login?msg=' + encodeURIComponent('Invalid username'));

  const bcrypt = require('bcryptjs');
  if (adminPasswordHash) {
    const ok = await bcrypt.compare(password || '', adminPasswordHash);
    if (ok) {
      req.session.isAdmin = true;
      return res.redirect('/admin');
    }
    return res.redirect('/admin/login?msg=' + encodeURIComponent('Invalid password'));
  }

  // fallback to plain password env (not recommended)
  if (adminPassword && password === adminPassword) {
    req.session.isAdmin = true;
    return res.redirect('/admin');
  }

  return res.redirect('/admin/login?msg=' + encodeURIComponent('Invalid password (no valid hash configured)'));
});

// Logout
router.get('/logout', (req, res) => {
  if (req && req.session) req.session.destroy(() => {});
  return res.redirect('/admin/login?msg=' + encodeURIComponent('Logged out'));
});

async function loadCreds() {
  // If keytar is available, use OS secure storage
  if (keytar) {
    try {
      const secret = await keytar.getPassword(SERVICE, ACCOUNT);
      if (secret) return JSON.parse(secret);
    } catch (err) {
      console.warn('keytar: failed to load creds:', err.message);
    }
    return { username: '', api_key: '' };
  }

  // Fallback: no secure store available
  return { username: '', api_key: '' };
}

async function saveCreds(username, api_key) {
  if (keytar) {
    try {
      const data = { username: username || '', api_key: api_key || '' };
      await keytar.setPassword(SERVICE, ACCOUNT, JSON.stringify(data));
      return true;
    } catch (err) {
      console.error('keytar: failed to save creds:', err.message);
      return false;
    }
  }

  // Fallback: cannot save
  console.warn('keytar not available; credentials not saved.');
  return false;
}

// Test credentials against e621 by requesting a single safe post
function testE621Creds(username, api_key) {
  return new Promise((resolve) => {
    const https = require('https');
    const qs = new URLSearchParams({ tags: 'rating:safe', limit: '1' }).toString();
    const url = new URL(`https://e621.net/posts.json?${qs}`);

    const token = Buffer.from(`${username}:${api_key}`).toString('base64');
    const opts = {
      method: 'GET',
      headers: {
        'User-Agent': process.env.E621_USER_AGENT || 'DiscordBot/1.0 (contact: replace_with_your_email)',
        'Accept': 'application/json',
        'Authorization': `Basic ${token}`
      }
    };

    const req = https.request(url, opts, (res) => {
      // treat 2xx as success
      if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) return resolve({ ok: true, status: res.statusCode });
      // otherwise not authorized or other error
      return resolve({ ok: false, status: res.statusCode });
    });
    req.on('error', (err) => resolve({ ok: false, error: err.message }));
    req.end();
  });
}

// Admin panel - show and edit e621 credentials
router.get('/', adminAuth, async (req, res) => {
  const creds = await loadCreds();
  // mask api_key for display
  const masked = creds.api_key ? creds.api_key.replace(/.(?=.{4})/g, '*') : '';
  // message support via query params (status=success|error, msg=...)
  const status = req.query.status || null;
  const msg = req.query.msg ? decodeURIComponent(req.query.msg) : null;
  const keytarAvailable = !!keytar;
  return res.render('admin', { creds: { username: creds.username || '', api_key: masked }, status, msg, keytarAvailable });
});

// Save credentials (POST) - will save to keytar then validate and redirect with result
router.post('/save', adminAuth, express.urlencoded({ extended: false }), async (req, res) => {
  const { username, api_key } = req.body || {};
  const ok = await saveCreds(username, api_key);
  if (!ok) return res.redirect('/admin?status=error&msg=' + encodeURIComponent('Failed to save credentials (keytar unavailable or error)'));

  // validate creds
  const test = await testE621Creds(username, api_key);
  if (test.ok) return res.redirect('/admin?status=success&msg=' + encodeURIComponent('Credentials saved and validated'));
  return res.redirect('/admin?status=error&msg=' + encodeURIComponent('Saved but validation failed (status ' + (test.status || test.error) + ')'));
});

// Delete stored credentials
router.post('/delete', adminAuth, express.urlencoded({ extended: false }), async (req, res) => {
  if (!keytar) return res.redirect('/admin?status=error&msg=' + encodeURIComponent('Keytar not available; nothing to delete'));
  try {
    await keytar.deletePassword(SERVICE, ACCOUNT);
    return res.redirect('/admin?status=success&msg=' + encodeURIComponent('Credentials deleted'));
  } catch (err) {
    return res.redirect('/admin?status=error&msg=' + encodeURIComponent('Failed to delete credentials: ' + err.message));
  }
});

module.exports = router;
