process.env.NODE_ENV = 'test';

const request = require('supertest');
const { assert } = require('chai');
const app = require('../config/express');
const base58 = require('../api/helpers/base58');
const Url = require('../api/models/Url');

const longUrl = 'https://example.com/articles/jwt-authentication-service';

function shorten(url) {
  return request(app).post('/api/shorten').send({ url });
}

function codeOf(res) {
  return res.body.shortUrl.split('/').pop();
}

describe('Url', () => {
  before(async () => {
    await Url.sync({ force: true });
  });

  describe('POST /api/shorten', () => {
    const publicUrl = process.env.PUBLIC_URL;

    afterEach(() => {
      if (publicUrl === undefined) {
        delete process.env.PUBLIC_URL;
      } else {
        process.env.PUBLIC_URL = publicUrl;
      }
    });

    it('creates a short link with a Base58 code', async () => {
      const res = await shorten(longUrl).expect(201);
      assert.match(codeOf(res), /^[1-9A-HJ-NP-Za-km-z]+$/);
    });

    it('returns the same code for the same URL', async () => {
      const first = await shorten(longUrl).expect(201);
      const second = await shorten(longUrl).expect(201);
      assert.equal(codeOf(second), codeOf(first));
    });

    it('returns different codes for different URLs', async () => {
      const first = await shorten(`${longUrl}?page=1`).expect(201);
      const second = await shorten(`${longUrl}?page=2`).expect(201);
      assert.notEqual(codeOf(second), codeOf(first));
    });

    it('returns different codes for URLs that differ only in case', async () => {
      const lower = await shorten('https://example.com/path').expect(201);
      const mixed = await shorten('https://example.com/Path').expect(201);
      assert.notEqual(codeOf(mixed), codeOf(lower));
    });

    it('builds the link from PUBLIC_URL when it is set', async () => {
      process.env.PUBLIC_URL = 'https://short.example/';
      const res = await shorten(longUrl).expect(201);
      assert.equal(res.body.shortUrl, `https://short.example/${codeOf(res)}`);
    });

    it('returns 400 when the URL is missing', async () => {
      await request(app).post('/api/shorten').send({}).expect(400);
    });

    it('returns 400 when the URL is not an http or https URL', async () => {
      await shorten('ftp://example.com/file').expect(400);
      await shorten('not a url').expect(400);
    });

    it('returns 400 when the URL does not fit in the database column', async () => {
      await shorten(`https://example.com/${'a'.repeat(256)}`).expect(400);
    });
  });

  describe('GET /:encodedId', () => {
    it('redirects to the original URL', async () => {
      const code = codeOf(await shorten(longUrl).expect(201));
      const res = await request(app).get(`/${code}`).expect(302);
      assert.equal(res.headers.location, longUrl);
    });

    it('redirects each URL that differs only in case to its own target', async () => {
      for (const url of ['https://example.com/path', 'https://example.com/Path']) {
        const code = codeOf(await shorten(url).expect(201));
        const res = await request(app).get(`/${code}`).expect(302);
        assert.equal(res.headers.location, url);
      }
    });

    it('redirects to the site root when the code is not stored', async () => {
      const unusedId = (await Url.max('id')) + 1000;
      const res = await request(app).get(`/${base58.encode(unusedId)}`).expect(302);
      assert.equal(new URL(res.headers.location).pathname, '/');
    });

    it('returns 404 for a code with characters outside the alphabet', async () => {
      for (const code of ['0', 'O', 'I', 'l', 'ab_c', 'ab-c', 'favicon.ico']) {
        await request(app).get(`/${code}`).expect(404);
      }
    });
  });
});
