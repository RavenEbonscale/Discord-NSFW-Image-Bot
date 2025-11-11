const express = require('express');
const https = require('https');
const { URL } = require('url');
const parser = require('../scripts/u18chan/u18chan');

const router = express.Router();

async function fetchText(url) {
      let response = await fetch(url)
    let html = await response.text()
    return html;
}

// Render form
router.get('/', (req, res) => {
  res.render('u18', { urls: null, error: null, source: '' });
});

// POST form - accepts either `url` or `html` in body
router.post('/parse', async (req, res) => {
  try {
    const { url, html } = req.body || {};
    let content = '';
    let source = '';
    if (url) {
      source = url;
      content = await fetchText(url);
    } else if (html) {
      source = 'raw';
      content = html;
    } else {
      return res.render('u18', { urls: [], error: 'No url or html provided', source: '' });
    }

    const urls = parser.parse(content || '');
    return res.render('u18', { urls, error: null, source });
  } catch (err) {
    console.error('u18 parse error', err);
    return res.render('u18', { urls: [], error: String(err), source: '' });
  }
});

// API: GET /u18/api?url=...
router.get('/api', async (req, res) => {
  try {
    const url = req.query.url;
    if (!url) return res.status(400).json({ error: 'Missing url parameter' });
    const content = await fetchText(url);

    const urls = parser.parse(content || '');
    return res.json({ urls });
  } catch (err) {
    return res.status(502).json({ error: String(err) });
  }
});

module.exports = router;
