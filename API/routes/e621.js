const express = require('express');
const https = require('https');
const querystring = require('querystring');
let keytar;
try {
	keytar = require('keytar');
} catch (err) {
	keytar = null; // keytar not installed; we'll fallback to env only
}

const router = express.Router();

const SERVICE = process.env.KEYTAR_SERVICE || 'discordbot_e621';
const ACCOUNT = process.env.KEYTAR_ACCOUNT || 'e621_creds';

async function loadStoredCreds() {
	if (!keytar) return null;
	try {
		const secret = await keytar.getPassword(SERVICE, ACCOUNT);
		if (secret) return JSON.parse(secret);
	} catch (err) {
		console.warn('Failed to read stored creds from keytar:', err.message);
	}
	return null;
}
// Build auth headers from request override -> env vars -> stored creds
// Priority: request headers (X-E621-USER / X-E621-KEY) -> env vars (E621_USERNAME / E621_API_KEY) -> stored creds (keytar)
async function buildAuthHeaders(req) {
	const reqUser = req && (req.get('x-e621-user') || req.headers['x-e621-user']);
	const reqKey = req && (req.get('x-e621-key') || req.headers['x-e621-key']);

	const envUser = process.env.E621_USERNAME;
	const envKey = process.env.E621_API_KEY;
	const stored = await loadStoredCreds();

	const user = reqUser || envUser || (stored && stored.username);
	const key = reqKey || envKey || (stored && stored.api_key);

	if (user && key) {
		const token = Buffer.from(`${user}:${key}`).toString('base64');
		return { Authorization: `Basic ${token}` };
	}
	return {};
}

// Helper to perform HTTPS GET and return parsed JSON
function fetchJson(url, headers = {}) {
	return new Promise((resolve, reject) => {
		const options = new URL(url);
		options.headers = headers;

		const req = https.request(options, (res) => {
			let data = '';

			res.on('data', (chunk) => { data += chunk; });
			res.on('end', () => {
				try {
					const parsed = JSON.parse(data);
					resolve({ parsed, res });
				} catch (err) {
					reject(new Error('Invalid JSON from upstream'));
				}
			});
		});

		req.on('error', (err) => reject(err));
		req.end();
	});
}

/**
 * GET /e621/posts
 * Query params:
 *  - tags (required): e621 tags string, e.g. "rating:explicit black_hair"
 *  - limit (optional): number (default 5, max 100)
 *  - page (optional): numeric page (default 1)
 *
 * Example: /e621/posts?tags=cat&limit=3
 */
router.get('/posts', async (req, res) => {
	console.info('e621 view render requested with query:', req.query);
	try {
		const tags = req.query.tags;
		if (!tags) return res.status(400).json({ error: 'Missing required query parameter: tags' });
		let limit = parseInt(req.query.limit, 10);
		if (Number.isNaN(limit) || limit <= 0) limit = 5;
		if (limit > 100) limit = 100;

		let page = parseInt(req.query.page, 10);
		if (Number.isNaN(page) || page <= 0) page = 1;
		const params = {
			tags: tags,
			limit: limit,
			page: page
		};
		const qs = querystring.stringify(params);
		const url = `https://e621.net/posts.json?${qs}`;
		// e621 requires a descriptive User-Agent. Provide via env or use a default placeholder.
		const userAgent = process.env.E621_USER_AGENT || 'DiscordBot/1.0 (contact: replace_with_your_email)';

				const authHeaders = await buildAuthHeaders(req);
				const { parsed, res: upstreamRes } = await fetchJson(url, {
					'User-Agent': userAgent,
					'Accept': 'application/json',
					...authHeaders
				});
		// Forward some useful headers for clients (e.g., rate-limit info) if present
		const forwardHeaders = ['x-ratelimit-limit', 'x-ratelimit-remaining', 'x-ratelimit-reset'];
		forwardHeaders.forEach((h) => {
			const val = upstreamRes.headers[h];
			if (val) res.setHeader(h, val);
		});

		return res.json(parsed);
	} catch (err) {
		console.error('e621 proxy error:', err);
		return res.status(502).json({ error: 'Failed to fetch from e621', details: err.message });
	}
});

// Rendered view: GET /e621
// If query params are provided, they are passed through to the API call.
router.get('/', async (req, res) => {
	
	try {
		const tags = req.query.tags || 'rating:safe';

		let limit = parseInt(req.query.limit, 10);
		if (Number.isNaN(limit) || limit <= 0) limit = 5;
		if (limit > 100) limit = 100;

		let page = parseInt(req.query.page, 10);
		if (Number.isNaN(page) || page <= 0) page = 1;

		const qs = querystring.stringify({ tags, limit, page });
		const url = `https://e621.net/posts.json?${qs}`;
		const userAgent = process.env.E621_USER_AGENT || 'DiscordBot/1.0 (contact: replace_with_your_email)';

				const authHeaders = await buildAuthHeaders(req);
				const { parsed } = await fetchJson(url, {
					'User-Agent': userAgent,
					'Accept': 'application/json',
					...authHeaders
				});

		// Render the ejs template with posts data
		return res.render('e621', { posts: parsed.posts || [], meta: parsed });
	} catch (err) {
		console.error('e621 render error:', err);
		return res.status(502).render('e621', { posts: [], meta: { error: err.message } });
	}
});


// Note: rendering route above already handles rendering with posts. No duplicate default route.


module.exports = router;
