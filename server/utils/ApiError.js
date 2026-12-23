// An error we expect (bad input, not found...) with the HTTP status to send.
class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = ApiError;
