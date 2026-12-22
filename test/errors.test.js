process.env.NODE_ENV = 'test';

const { assert } = require('chai');
const errorHandler = require('../config/middleware/errorHandler');

function fakeResponse({ headersSent = false } = {}) {
  return {
    headersSent,
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

describe('error handler', () => {
  describe('unexpected errors', () => {
    let logged;
    let consoleError;

    beforeEach(() => {
      logged = [];
      consoleError = console.error;
      console.error = (...args) => logged.push(args);
    });

    afterEach(() => {
      console.error = consoleError;
    });

    it('answers 500 with a generic message', () => {
      const res = fakeResponse();
      errorHandler(new Error('connection lost'), {}, res, () => {});
      assert.equal(res.statusCode, 500);
      assert.deepEqual(res.body, { error: 'Internal server error' });
    });

    it('logs the name, message and stack frames, never the error object', () => {
      const err = Object.assign(new Error('Data too long'), {
        name: 'SequelizeDatabaseError',
        sql: 'INSERT INTO Urls VALUES (?)',
        parameters: ['https://example.com/private-token'],
      });

      errorHandler(err, {}, fakeResponse(), () => {});

      assert.lengthOf(logged, 1);
      assert.lengthOf(logged[0], 1);
      assert.isString(logged[0][0]);
      assert.match(logged[0][0], /^SequelizeDatabaseError: Data too long\n\s+at /);
      assert.notInclude(logged[0][0], 'private-token');
      assert.notInclude(logged[0][0], 'INSERT');
    });

    it('does not throw when something other than an Error is thrown', () => {
      const res = fakeResponse();
      errorHandler('boom', {}, res, () => {});
      assert.equal(res.statusCode, 500);
      assert.deepEqual(logged, [['boom']]);
    });
  });

  it('passes the error on when the response has already started', () => {
    const err = new Error('late');
    const res = fakeResponse({ headersSent: true });
    let passed;

    errorHandler(err, {}, res, (e) => {
      passed = e;
    });

    assert.equal(passed, err);
    assert.isNull(res.statusCode);
  });
});
