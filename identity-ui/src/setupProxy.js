const { createProxyMiddleware } = require('http-proxy-middleware');

// Setup proxy for API and auth calls to backend server
module.exports = function (app) {
  // Proxy only API and auth calls
  app.use(
    ['/api', '/auth'],
    createProxyMiddleware({
      target: 'http://localhost:5000',
      changeOrigin: true,
    })
  );
};
