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
  const names = ['DB_USER', 'DB_PASSWORD'];
  const modulePath = require.resolve('../config/env/production');
  let saved;

  const load = () => {
    delete require.cache[modulePath];
    return require(modulePath);
  };

  beforeEach(() => {
    saved = Object.fromEntries(names.map((name) => [name, process.env[name]]));
    process.env.DB_USER = 'app';
    process.env.DB_PASSWORD = 'database-password';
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
  });

  names.forEach((name) => {
    it(`refuses to start without ${name}`, () => {
      delete process.env[name];

      assert.throws(load, `Missing required environment variable ${name}`);
    });
  });
});
