const { STATUS_CODES } = require('http');
const express = require('express');
const path = require('path');
const routes = require('./routes/index');
const errorHandler = require('./middleware/errorHandler');

const httpError = (status) => Object.assign(new Error(STATUS_CODES[status]), { status });

const app = express();

if (process.env.TRUST_PROXY === 'true' || process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1);
}

// Express decodes a path only for routes with a parameter, so any other path with an
// invalid percent escape (such as /a/%E0%A4%A) would reach the routes and answer 404.
app.use((req, res, next) => {
  try {
    decodeURIComponent(req.path);
  } catch {
    return next(httpError(400));
  }

  return next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(path.resolve(), 'view')));

app.get('/', (req, res) => {
  res.sendFile(path.join(path.resolve(), 'view/index.html'));
});

app.use('/', routes);

app.use((req, res, next) => next(httpError(404)));

app.use(errorHandler);

module.exports = app;
