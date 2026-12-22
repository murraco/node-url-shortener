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
