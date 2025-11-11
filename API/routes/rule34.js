const express = require('express');
const  router = express.Router();
const https = require('https');
const { config } = require('process');

const querystring = require('querystring');
require('dotenv').config();
// Render Rule34 page
router.get('/', async (req, res) => {
  res.render('rule34', { pageName: 'Rule34 Page' ,title: 'Rule34 Page' ,meta:[] });
});

router.post('/search', express.urlencoded({ extended: false }), async (req, res) => {
    try {
        const { tags,limit } = req.body || {};
        const queryParams = querystring.stringify({
            tags: tags || '',
            limit: limit || 20,
   
        });
        const url = `https://api.rule34.xxx/index.php?page=dapi&s=post&q=index&${queryParams}&json=1${process.env.Rule34_API || ''}`;  
        const { parsed } = await fetchJson(url, {
            'User-Agent': 'DiscordBot/1.0 (contact: replace_with_your_email)',
            'Accept': 'application/json'
        });
        return res.render('rule34', { posts: parsed || [], pageName: 'Rule34 Page' ,title: 'Rule34 Page',meta:[] });
    } catch (err) {
        console.error('Rule34 fetch error:', err);
        return res.render('rule34', { posts: [], pageName: 'Rule34 Page' ,title: 'Rule34 Page' ,meta: { error: err.message }});
    }});


router.get('/search', async (req, res) => {

    const tags = req.query.tags || '';
    const limit  = req.query.limit || 20;

    

        const queryParams = querystring.stringify({
            tags: tags,
            limit: limit,
          

        });
        const url = `https://api.rule34.xxx/index.php?page=dapi&s=post&q=index&${queryParams}&json=1${process.env.Rule34_API || ''}`;  
        try {
            const { parsed } = await fetchJson(url, {
                'User-Agent': 'DiscordBot/1.0 (contact: replace_with_your_email)',
                'Accept': 'application/json',
                
            });
            // Process the parsed data as needed
      
            return res.json({ posts:parsed|| [] });

        } catch (err) { 
            console.error('Rule34 fetch error:', err);
            return res.status(502).json({ error: 'Failed to fetch from Rule34', details: err.message });    
        }                   



});

router.get('/api', async (req, res) => {

    return res.status(404).json({ error: 'Use /r34/search endpoint with tags and limit query parameters' });
});

async function fetchJson(url, headers) {
    return new Promise((resolve, reject) => {
        const req = https.get(url, { headers }, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    resolve({ parsed, res });
                } catch (err) {
                    reject(new Error('Failed to parse JSON response: ' + err.message));
                }
            });
        });

        req.on('error', (err) => reject(err));
        req.end();
    });
}


module.exports = router;




