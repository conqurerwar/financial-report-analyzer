export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, _next) {
  const status = err.statusCode || err.status || 500;
  if (status >= 500) {
    console.error('[Server Error]', err);
  }
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
}
