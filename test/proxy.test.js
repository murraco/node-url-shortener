const { assert } = require('chai');

describe('TRUST_PROXY', () => {
  const modulePath = require.resolve('../config/express');
  let saved;

  const trustSetting = (value) => {
    if (value === undefined) {
      delete process.env.TRUST_PROXY;
    } else {
      process.env.TRUST_PROXY = value;
    }
    delete require.cache[modulePath];

    return require(modulePath).get('trust proxy');
  };

  beforeEach(() => {
    saved = process.env.TRUST_PROXY;
  });

  afterEach(() => {
    if (saved === undefined) {
      delete process.env.TRUST_PROXY;
    } else {
      process.env.TRUST_PROXY = saved;
    }
    delete require.cache[modulePath];
  });

  it('trusts one proxy when it is true', () => {
    assert.equal(trustSetting('true'), 1);
  });

  [undefined, '', '1', 'false', 'yes'].forEach((value) => {
    it(`trusts no proxy when it is ${JSON.stringify(value)}`, () => {
      assert.isFalse(trustSetting(value));
    });
  });
});
