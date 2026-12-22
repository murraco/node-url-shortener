process.env.NODE_ENV = 'test';

const request = require('supertest');
const { assert } = require('chai');
const app = require('../config/express');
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
  describe('client errors', () => {
    it('answers 400 for a malformed percent escape in the path', async () => {
      const res = await request(app).get('/%E0%A4%A').expect(400);
      assert.deepEqual(res.body, { error: 'Bad Request' });
    });

    it('answers 400 for malformed JSON', async () => {
      const res = await request(app)
        .post('/api/shorten')
        .set('Content-Type', 'application/json')
        .send('{"url":')
        .expect(400);
      assert.deepEqual(res.body, { error: 'Bad Request' });
    });

    it('answers 413 for a body over the size limit', async () => {
      const res = await request(app)
        .post('/api/shorten')
        .send({ url: `https://example.com/${'a'.repeat(200 * 1024)}` })
        .expect(413);
      assert.deepEqual(res.body, { error: 'Payload Too Large' });
    });

    it('answers 400 for a malformed percent escape in a path with several segments', async () => {
      const res = await request(app).get('/a/%E0%A4%A').expect(400);
      assert.deepEqual(res.body, { error: 'Bad Request' });
    });

    it('answers 404 for a path that no route handles', async () => {
      const res = await request(app).get('/a/b').expect(404);
      assert.deepEqual(res.body, { error: 'Not Found' });
    });

    it('answers 404 for a method that a route does not handle', async () => {
      const res = await request(app).put('/api/shorten').expect(404);
      assert.deepEqual(res.body, { error: 'Not Found' });
    });

    it('reads the status from statusCode when status is missing', () => {
      const res = fakeResponse();
      errorHandler(Object.assign(new Error('nope'), { statusCode: 404 }), {}, res, () => {});
      assert.equal(res.statusCode, 404);
      assert.deepEqual(res.body, { error: 'Not Found' });
    });
  });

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

    it('answers 500 when the status is not a client error', () => {
      const res = fakeResponse();
      errorHandler(Object.assign(new Error('bad gateway'), { status: 502 }), {}, res, () => {});
      assert.equal(res.statusCode, 500);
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
