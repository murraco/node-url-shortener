const { assert } = require('chai');
const base58 = require('../api/helpers/base58');

describe('base58', () => {
  it('encodes ids with the Base58 alphabet', () => {
    assert.equal(base58.encode(1), '2');
    assert.equal(base58.encode(58), '21');
  });

  it('decodes what it encodes', () => {
    for (const id of [1, 57, 58, 3364, 123456789, 2147483647]) {
      assert.equal(base58.decode(base58.encode(id)), id);
    }
  });

  it('rejects characters outside the alphabet', () => {
    for (const code of ['0', 'O', 'I', 'l', 'ab c', 'ab_c', 'a.b', '2\u00e9']) {
      assert.isNull(base58.decode(code), code);
    }
  });

  it('rejects empty and non-string input', () => {
    for (const code of ['', undefined, null, 2, {}]) {
      assert.isNull(base58.decode(code));
    }
  });

  it('rejects codes that encode() would never produce', () => {
    assert.isNull(base58.decode('1'));
    assert.isNull(base58.decode('12'));
  });

  it('rejects codes too long to decode exactly', () => {
    assert.isNull(base58.decode('z'.repeat(20)));
    assert.isNull(base58.decode('z'.repeat(500)));
  });
});
