const path = require('path');

const defaultFile = path.join(__dirname, '..', '.env');

// Reads a .env file into process.env when it exists. Variables that are already set
// win over the file, so a deployment can still override anything from its own environment.
function loadEnv(file = defaultFile) {
  try {
    process.loadEnvFile(file);
  } catch (e) {
    if (e.code !== 'ENOENT') {
      throw e;
    }
  }
}

module.exports = loadEnv;
