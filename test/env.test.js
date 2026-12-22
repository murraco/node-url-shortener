const fs = require('fs');
const os = require('os');
const path = require('path');
const { assert } = require('chai');

const loadEnv = require('../config/load-env');

describe('loadEnv', () => {
  let dir;
  let file;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'node-url-shortener-env-'));
    file = path.join(dir, '.env');
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
    delete process.env.NODE_URL_SHORTENER_TEST_FROM_FILE;
    delete process.env.NODE_URL_SHORTENER_TEST_ALREADY_SET;
  });

  it('copies the values of the file into process.env', () => {
    fs.writeFileSync(file, 'NODE_URL_SHORTENER_TEST_FROM_FILE=from-file\n');

    loadEnv(file);

    assert.equal(process.env.NODE_URL_SHORTENER_TEST_FROM_FILE, 'from-file');
  });

  it('keeps a variable that is already set in the environment', () => {
    process.env.NODE_URL_SHORTENER_TEST_ALREADY_SET = 'from-shell';
    fs.writeFileSync(file, 'NODE_URL_SHORTENER_TEST_ALREADY_SET=from-file\n');

    loadEnv(file);

    assert.equal(process.env.NODE_URL_SHORTENER_TEST_ALREADY_SET, 'from-shell');
  });

  it('does nothing when the file does not exist', () => {
    assert.doesNotThrow(() => loadEnv(path.join(dir, 'missing.env')));
  });
});

describe('entry points', () => {
  const root = path.join(__dirname, '..');

  it('index.js loads .env before it reads the environment config', () => {
    const source = fs.readFileSync(path.join(root, 'index.js'), 'utf8');
    const loadCall = source.indexOf("require('./config/load-env')()");
    const configRequire = source.indexOf("require('./config/sequelize')");

    assert.isAtLeast(loadCall, 0, 'index.js must call load-env');
    assert.isBelow(loadCall, configRequire);
  });

  it('config/database.js loads .env first, because Sequelize CLI reads it directly', () => {
    const source = fs.readFileSync(path.join(root, 'config', 'database.js'), 'utf8');

    assert.isTrue(source.startsWith("require('./load-env')();"));
  });
});
