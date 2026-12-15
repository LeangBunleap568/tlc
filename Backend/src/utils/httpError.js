// Create an error that errorHandler turns into { message } with this HTTP status
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

module.exports = { httpError };
