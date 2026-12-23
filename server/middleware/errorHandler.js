function notFound(req, res) {
  res.status(404).json({ message: 'Route not found' });
}

// Express knows this is the error handler because it takes four arguments.
function errorHandler(err, req, res, next) {
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)
      .map((e) => (e.name === 'CastError' ? `${e.path} is invalid` : e.message))
      .join(', ');
    return res.status(400).json({ message });
  }

  // Our own ApiError, or a client error from Express such as broken JSON.
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ message: err.message });
  }

  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
}

module.exports = { notFound, errorHandler };
