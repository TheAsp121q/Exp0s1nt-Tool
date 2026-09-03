const fs = require('fs');
const paths = require('./dataPaths');

const DEFAULT_CONFIG = {
    RATE_LIMIT_PER_IP_PER_MINUTE: 30,
    RATE_LIMIT_GLOBAL_PER_MINUTE: 1000,
    MAX_QUERY_LENGTH: 500,
    MAX_RESULT_LIMIT: 500
};

function getConfig() {
    const configPath = paths.configPath();
    if (!fs.existsSync(configPath)) {
        saveConfig(DEFAULT_CONFIG);
        return DEFAULT_CONFIG;
    }
    try {
        return { ...DEFAULT_CONFIG, ...JSON.parse(fs.readFileSync(configPath, 'utf8')) };
    } catch (e) {
        return DEFAULT_CONFIG;
    }
}

function saveConfig(config) {
    paths.ensureDataDir();
    fs.writeFileSync(paths.configPath(), JSON.stringify(config, null, 2));
}

module.exports = { getConfig, saveConfig };
