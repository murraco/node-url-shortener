const { STATUS_CODES } = require('http');

// Only the name, message and stack frames are logged: Sequelize errors carry the SQL and
// its parameters as properties, which can hold what users submitted.
function summarize(err) {
  if (!(err instanceof Error)) {
    return String(err);
  }

  const frames = String(err.stack)
    .split('\n')
    .filter((line) => line.trim().startsWith('at '));
  return [`${err.name}: ${err.message}`, ...frames].join('\n');
}

// Express' default handler answers with an HTML stack trace, so every error becomes JSON here.
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Express, body-parser and other http-errors carry a 4xx status the client can act on,
  // such as 400 for a malformed JSON body or a malformed percent escape in the path.
  const status = err && (err.status || err.statusCode);
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return res.status(status).json({ error: STATUS_CODES[status] });
  }

  // err.message stays out of the response because it can carry SQL and host details.
  console.error(summarize(err));
  return res.status(500).json({ error: 'Internal server error' });
}

module.exports = errorHandler;
