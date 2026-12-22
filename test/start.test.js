const path = require('path');
const { spawnSync } = require('child_process');
const { assert } = require('chai');

describe('index.js', () => {
  it('logs one line and exits with 1 when the database is unreachable', function startFailure() {
    this.timeout(15000);

    const result = spawnSync(process.execPath, [path.join(__dirname, '..', 'index.js')], {
      env: { ...process.env, NODE_ENV: 'test', DB_HOST: '127.0.0.1', DB_PORT: '1' },
      encoding: 'utf8',
    });

    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^Unable to start: connect ECONNREFUSED 127\.0\.0\.1:1\n$/);
  });
});
