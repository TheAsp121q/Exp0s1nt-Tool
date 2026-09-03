const fs = require('fs');
const paths = require('./dataPaths');

function readJson(filePath, fallback) {
    if (!fs.existsSync(filePath)) return fallback;
    try {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (e) {
        return fallback;
    }
}

function writeJson(filePath, data) {
    paths.ensureDataDir();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function bootstrap() {
    paths.ensureDataDir();

    if (process.env.PERSIST_DATA) {
        try {
            const blob = JSON.parse(Buffer.from(process.env.PERSIST_DATA, 'base64').toString('utf8'));
            if (blob.users) writeJson(paths.usersPath(), blob.users);
            if (blob.conversations) writeJson(paths.conversationsPath(), blob.conversations);
            writeJson(paths.persistPath(), blob);
            return;
        } catch (e) {
            console.error('[PERSIST] PERSIST_DATA invalid');
        }
    }

    if (process.env.USERS_JSON) {
        try {
            const users = JSON.parse(process.env.USERS_JSON);
            const existing = readJson(paths.usersPath(), {});
            writeJson(paths.usersPath(), { ...users, ...existing });
        } catch (e) {
            console.error('[PERSIST] USERS_JSON invalid');
        }
    }

    if (process.env.CONVERSATIONS_JSON) {
        try {
            const conv = JSON.parse(process.env.CONVERSATIONS_JSON);
            const existing = readJson(paths.conversationsPath(), {});
            writeJson(paths.conversationsPath(), { ...conv, ...existing });
        } catch (e) {
            console.error('[PERSIST] CONVERSATIONS_JSON invalid');
        }
    }

    const persistFile = paths.persistPath();
    if (fs.existsSync(persistFile)) {
        try {
            const blob = JSON.parse(fs.readFileSync(persistFile, 'utf8'));
            const users = readJson(paths.usersPath(), {});
            const conv = readJson(paths.conversationsPath(), {});
            if (blob.users && Object.keys(users).length === 0) writeJson(paths.usersPath(), blob.users);
            if (blob.conversations && Object.keys(conv).length === 0) writeJson(paths.conversationsPath(), blob.conversations);
        } catch (e) {}
    }
}

function snapshot() {
    const blob = {
        users: readJson(paths.usersPath(), {}),
        conversations: readJson(paths.conversationsPath(), {}),
        savedAt: new Date().toISOString()
    };
    writeJson(paths.persistPath(), blob);
    return blob;
}

function exportBase64() {
    const blob = snapshot();
    return Buffer.from(JSON.stringify(blob)).toString('base64');
}

module.exports = { bootstrap, snapshot, exportBase64, readJson, writeJson };
