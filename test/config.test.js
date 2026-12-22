const { assert } = require('chai');

describe('Database settings', () => {
  ['development', 'test'].forEach((env) => {
    it(`${env} allows public key retrieval for the first password login`, () => {
      const { mysql } = require(`../config/env/${env}`);

      assert.isTrue(mysql.dialectOptions.allowPublicKeyRetrieval);
    });
  });
});
