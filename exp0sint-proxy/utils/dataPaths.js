const path = require('path');
const fs = require('fs');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '../data');

function ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
}

function getPath(name) {
    ensureDataDir();
    return path.join(DATA_DIR, name);
}

module.exports = {
    DATA_DIR,
    ensureDataDir,
    usersPath: () => getPath('users.json'),
    conversationsPath: () => getPath('conversations.json'),
    configPath: () => getPath('config.json'),
    logsPath: () => getPath('logs.json'),
    persistPath: () => getPath('persist.json')
};
