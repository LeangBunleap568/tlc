// When the URL does not exist
function notFound(req, res) {
  res.status(404).json({ message: 'Route not found' });
}

// When something goes wrong in the code or the database
// (Express 5 sends errors from async controllers here automatically)
function errorHandler(err, req, res, next) {
  // Body problems from express.json()
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'The request is too large' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The request body is not valid JSON' });
  }

  // Our own errors with a status (e.g. httpError(409, '...'))
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ message: err.message });
  }

  // PostgreSQL errors (short messages: no table or column details are sent to the browser)
  if (err.code === '23505') {
    return res.status(409).json({ message: 'This already exists (it must be unique)' });
  }
  if (err.code === '23503') {
    return res.status(409).json({ message: 'This is still linked to other data' });
  }
  if (err.code === '23502' || err.code === '23514' || err.code === '22P02' || err.code === '22003') {
    return res.status(400).json({ message: 'Some data is missing or not valid' });
  }

  // Unknown error: full details only in the server terminal
  console.error(err);
  res.status(500).json({ message: 'Server error' });
}

module.exports = {
  notFound,
  errorHandler,
};
