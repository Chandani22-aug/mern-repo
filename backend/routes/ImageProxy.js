const express = require('express');
const https = require('https');
const http = require('http');
const { URL } = require('url');

const router = express.Router();

// Allow-list of remote hosts we permit proxying from
const ALLOWED_HOSTS = new Set([
  'cdn.dummyjson.com',
  'i.dummyjson.com',
  'dummyjson.com',
]);

router.get('/image-proxy', async (req, res) => {
  try {
    const { url } = req.query;
    if (!url || typeof url !== 'string') {
      return res.status(400).send('Missing url');
    }
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return res.status(400).send('Invalid url');
    }

    const host = parsed.hostname;
    if (!ALLOWED_HOSTS.has(host)) {
      return res.status(400).send('Host not allowed');
    }

    const client = parsed.protocol === 'https:' ? https : http;
    let finished = false;
    function safeEnd(status, msg) {
      if (!finished && !res.headersSent && !res.finished) {
        finished = true;
        res.status(status).send(msg);
      }
    }

    const reqUp = client.get(parsed.toString(), (upRes) => {
      if (finished || res.headersSent || res.finished) return;
      if (upRes.statusCode && upRes.statusCode >= 300 && upRes.statusCode < 400 && upRes.headers.location) {
        // Follow one level of redirect by issuing a new internal request
        const next = upRes.headers.location;
        upRes.resume(); // drain
        if (!next) return safeEnd(502, 'Bad redirect');
        // Avoid infinite loops by only following once
        const redirected = new URL(next, parsed);
        const allowed = ALLOWED_HOSTS.has(redirected.hostname);
        if (!allowed) return safeEnd(400, 'Host not allowed');
        // Issue a new proxied request and return to avoid duplicate writes
        return res.redirect(`/image-proxy?url=${encodeURIComponent(redirected.toString())}`);
      }
      if (upRes.statusCode !== 200) {
        return safeEnd(upRes.statusCode || 502, 'Upstream error');
      }
      // Forward headers that are safe for images
      const contentType = upRes.headers['content-type'] || 'image/jpeg';
      res.setHeader('Content-Type', contentType);
      if (upRes.headers['content-length']) {
        res.setHeader('Content-Length', upRes.headers['content-length']);
      }
      res.setHeader('Cache-Control', 'public, max-age=86400');
      upRes.on('error', () => {
        safeEnd(502, 'Proxy error');
      });
      upRes.pipe(res);
      upRes.on('end', () => {
        finished = true;
      });
    });
    reqUp.on('error', () => {
      safeEnd(502, 'Proxy error');
    });
    reqUp.setTimeout(15000, () => {
      reqUp.destroy(new Error('Timeout'));
      safeEnd(504, 'Timeout');
    });
  } catch (e) {
    if (!res.headersSent && !res.finished) res.status(500).send('Internal error');
  }
});

module.exports = router;
