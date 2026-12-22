const fs = require('fs');
const os = require('os');
const path = require('path');
const { assert } = require('chai');

describe('Database settings', () => {
  ['development', 'test'].forEach((env) => {
    it(`${env} allows public key retrieval for the first password login`, () => {
      const { mysql } = require(`../config/env/${env}`);

      assert.isTrue(mysql.dialectOptions.allowPublicKeyRetrieval);
    });

    it(`${env} defaults DB_PASSWORD only when it is unset`, () => {
      const modulePath = require.resolve(`../config/env/${env}`);
      const saved = process.env.DB_PASSWORD;
      const load = () => {
        delete require.cache[modulePath];
        return require(modulePath).mysql.password;
      };

      try {
        delete process.env.DB_PASSWORD;
        assert.equal(load(), 'root');

        process.env.DB_PASSWORD = '';
        assert.equal(load(), '');
      } finally {
        if (saved === undefined) {
          delete process.env.DB_PASSWORD;
        } else {
          process.env.DB_PASSWORD = saved;
        }
        delete require.cache[modulePath];
      }
    });
  });
});

describe('Production settings', () => {
  const names = ['DB_USER', 'DB_PASSWORD', 'DB_SSL', 'DB_SSL_CA'];
  const modulePath = require.resolve('../config/env/production');
  let saved;
  let dir;

  const load = () => {
    delete require.cache[modulePath];
    return require(modulePath);
  };

  beforeEach(() => {
    saved = Object.fromEntries(names.map((name) => [name, process.env[name]]));
    process.env.DB_USER = 'app';
    process.env.DB_PASSWORD = 'database-password';
    delete process.env.DB_SSL;
    delete process.env.DB_SSL_CA;
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'node-url-shortener-ca-'));
  });

  afterEach(() => {
    names.forEach((name) => {
      if (saved[name] === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = saved[name];
      }
    });
    delete require.cache[modulePath];
    fs.rmSync(dir, { recursive: true, force: true });
  });

  ['DB_USER', 'DB_PASSWORD'].forEach((name) => {
    it(`refuses to start without ${name}`, () => {
      delete process.env[name];

      assert.throws(load, `Missing required environment variable ${name}`);
    });
  });

  it('connects without TLS unless DB_SSL is true', () => {
    assert.isUndefined(load().mysql.dialectOptions);

    process.env.DB_SSL = 'false';
    process.env.DB_SSL_CA = path.join(dir, 'ca.pem');
    assert.isUndefined(load().mysql.dialectOptions);
  });

  it('verifies the server certificate when DB_SSL is true', () => {
    process.env.DB_SSL = 'true';

    assert.deepEqual(load().mysql.dialectOptions, { ssl: { rejectUnauthorized: true } });
  });

  it('trusts the CA named by DB_SSL_CA', () => {
    const file = path.join(dir, 'ca.pem');
    fs.writeFileSync(file, 'pem contents');
    process.env.DB_SSL = 'true';
    process.env.DB_SSL_CA = file;

    const { ssl } = load().mysql.dialectOptions;

    assert.isTrue(ssl.rejectUnauthorized);
    assert.equal(ssl.ca.toString(), 'pem contents');
  });
});
