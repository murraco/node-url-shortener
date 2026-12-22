const alphabet = '123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
const base = alphabet.length;

function encode(num) {
  let encoded = '';
  while (num) {
    const remainder = num % base;
    num = Math.floor(num / base);
    encoded = alphabet[remainder].toString() + encoded;
  }
  return encoded;
}

// Returns the id for a code that encode() could have produced, otherwise null:
// characters outside the alphabet, an empty string, leading "1"s (the zero digit)
// and numbers too large to be exact are all rejected.
function decode(str) {
  if (typeof str !== 'string' || str === '') {
    return null;
  }

  let decoded = 0;
  for (const char of str) {
    const index = alphabet.indexOf(char);
    if (index === -1) {
      return null;
    }
    decoded = decoded * base + index;
  }

  if (!Number.isSafeInteger(decoded) || encode(decoded) !== str) {
    return null;
  }
  return decoded;
}

module.exports.encode = encode;
module.exports.decode = decode;
