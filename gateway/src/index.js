const express = require('express');
const cors = require('cors');
const http = require('http');
const url = require('url');

const app = express();
const PORT = process.env.PORT || 8000;

// Service URLs (Docker Compose DNS)
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:5000';
const POST_SERVICE_URL = process.env.POST_SERVICE_URL || 'http://post-service:5000';
const COMMENT_SERVICE_URL = process.env.COMMENT_SERVICE_URL || 'http://comment-service:5000';

// CORS
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// ─── Health Check ────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'api-gateway' });
});

// ─── Route mapping ───────────────────────────────
function getTargetService(path) {
  // Comment/Like/Stats routes (must check before generic /api/posts)
  if (path.match(/^\/api\/posts\/[^/]+\/comments/)) return { target: COMMENT_SERVICE_URL, rewrite: '/api' };
  if (path.match(/^\/api\/posts\/[^/]+\/like/)) return { target: COMMENT_SERVICE_URL, rewrite: '/api' };
  if (path.match(/^\/api\/posts\/[^/]+\/stats/)) return { target: COMMENT_SERVICE_URL, rewrite: '/api' };
  
  // Auth & User routes
  if (path.startsWith('/api/auth')) return { target: USER_SERVICE_URL, rewrite: '/api' };
  if (path.startsWith('/api/users')) return { target: USER_SERVICE_URL, rewrite: '/api' };
  
  // Post routes
  if (path.startsWith('/api/posts')) return { target: POST_SERVICE_URL, rewrite: '/api' };
  if (path.startsWith('/api/categories')) return { target: POST_SERVICE_URL, rewrite: '/api' };
  
  // Comment routes
  if (path.startsWith('/api/comments')) return { target: COMMENT_SERVICE_URL, rewrite: '/api' };
  if (path.startsWith('/api/stats')) return { target: COMMENT_SERVICE_URL, rewrite: '/api' };
  
  return null;
}

// ─── Proxy Handler ───────────────────────────────
app.all('/api/*', (req, res) => {
  const route = getTargetService(req.originalUrl.split('?')[0]);
  
  if (!route) {
    return res.status(404).json({ error: 'Route not found' });
  }
  
  const targetUrl = url.parse(route.target);
  // Remove /api prefix to get service path
  const servicePath = req.originalUrl.replace(/^\/api/, '');
  
  const options = {
    hostname: targetUrl.hostname,
    port: targetUrl.port,
    path: servicePath,
    method: req.method,
    headers: { ...req.headers, host: targetUrl.host }
  };
  
  // Remove hop-by-hop headers
  delete options.headers['content-length'];

  console.log(`[PROXY] ${req.method} ${req.originalUrl} → ${route.target}${servicePath}`);

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(res);
  });

  proxyReq.on('error', (err) => {
    console.error(`[PROXY ERROR] ${err.message}`);
    if (!res.headersSent) {
      res.status(502).json({ error: 'Service unavailable', detail: err.message });
    }
  });

  req.pipe(proxyReq);
});

// ─── 404 Handler ─────────────────────────────────
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// ─── Start Server ────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚪 API Gateway running on port ${PORT}`);
  console.log(`   → User Service:    ${USER_SERVICE_URL}`);
  console.log(`   → Post Service:    ${POST_SERVICE_URL}`);
  console.log(`   → Comment Service: ${COMMENT_SERVICE_URL}`);
});

module.exports = app;
