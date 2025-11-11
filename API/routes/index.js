const express = require('express');
const router = express.Router();

// Home route - attempt to pre-populate a small meta object (recent posts)
router.get('/', async (req, res) => {
  let meta = {};
  try {
    // Try to fetch a small sample from our own e621 proxy to show on the dashboard
    const host = req.get('host');
    const protocol = req.protocol;
    const url = `${protocol}://${host}/e621/posts?tags=rating:safe&limit=6`;
    const resp = await fetch(url);
    if (resp && resp.ok) {
      const parsed = await resp.json();
      meta = parsed || {};
    }
  } catch (err) {
    // ignore errors, meta will be empty
    console.warn('Failed to prefetch e621 posts for dashboard:', err && err.message);
    meta = {};
  }

  // Detect whether keytar (OS keychain) is available
  let keytarAvailable = false;
  try {
    // eslint-disable-next-line global-require
    const keytar = require('keytar');
    keytarAvailable = !!keytar;
  } catch (e) {
    keytarAvailable = false;
  }

  res.render('index', { title: 'Home Page', pageName: 'Home Page!', meta, keytarAvailable });
});

module.exports = router;