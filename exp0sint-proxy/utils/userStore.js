const fs = require('fs');
const paths = require('./dataPaths');
const { snapshot } = require('./persistStore');

function loadUsers() {
    const usersPath = paths.usersPath();
    if (!fs.existsSync(usersPath)) return {};
    try {
        return JSON.parse(fs.readFileSync(usersPath, 'utf8'));
    } catch (e) {
        return {};
    }
}

function saveUsers(users) {
    paths.ensureDataDir();
    fs.writeFileSync(paths.usersPath(), JSON.stringify(users, null, 2));
    snapshot();
}

function getUserByKey(privateKey) {
    if (!privateKey || typeof privateKey !== 'string') return null;
    const sanitizedKey = privateKey.replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64);
    const users = loadUsers();
    const user = users[sanitizedKey];
    if (user) return { ...user, key: sanitizedKey, defaultLang: user.defaultLang || 'en' };
    return null;
}

function addUser(name, privateKey, leakosintApiKey) {
    const sanitizedKey = privateKey.replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64);
    const users = loadUsers();
    users[sanitizedKey] = {
        name: String(name).slice(0, 64).replace(/[<>"'&]/g, ''),
        leakosintApiKey: String(leakosintApiKey).slice(0, 128),
        createdAt: new Date().toISOString(),
        active: true,
        defaultLang: 'en',
        queriesUsed: 0
    };
    saveUsers(users);
    return sanitizedKey;
}

function removeUser(privateKey) {
    const sanitizedKey = privateKey.replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64);
    const users = loadUsers();
    delete users[sanitizedKey];
    saveUsers(users);
}

function toggleUser(privateKey, active) {
    const sanitizedKey = privateKey.replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64);
    const users = loadUsers();
    if (users[sanitizedKey]) {
        users[sanitizedKey].active = !!active;
        saveUsers(users);
    }
}

function getUsers() {
    const users = loadUsers();
    return Object.entries(users).map(([key, data]) => ({
        fullKey: key,
        name: data.name,
        active: data.active,
        createdAt: data.createdAt,
        leakosintApiKey: data.leakosintApiKey
    }));
}

function updateUser(privateKey, updates) {
    const sanitizedKey = privateKey.replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64);
    const users = loadUsers();
    if (!users[sanitizedKey]) return false;
    if (updates.name) {
        users[sanitizedKey].name = String(updates.name).slice(0, 64).replace(/[<>"'&]/g, '');
    }
    if (updates.leakosintApiKey) {
        users[sanitizedKey].leakosintApiKey = String(updates.leakosintApiKey).slice(0, 128);
    }
    if (updates.note !== undefined) {
        users[sanitizedKey].note = String(updates.note).slice(0, 256);
    }
    saveUsers(users);
    return true;
}

function regenerateUserKey(oldKey) {
    const crypto = require('crypto');
    const historyPath = paths.conversationsPath();
    const sanitizedOld = oldKey.replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64);
    const users = loadUsers();
    if (!users[sanitizedOld]) return null;
    const newKey = 'xp0-' + crypto.randomBytes(12).toString('hex');
    users[newKey] = { ...users[sanitizedOld] };
    delete users[sanitizedOld];
    saveUsers(users);

    if (fs.existsSync(historyPath)) {
        try {
            const hist = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
            if (hist[sanitizedOld]) {
                hist[newKey] = hist[sanitizedOld];
                delete hist[sanitizedOld];
                fs.writeFileSync(historyPath, JSON.stringify(hist, null, 2));
                snapshot();
            }
        } catch (e) {}
    }
    return newKey;
}

function updateUserPreferences(privateKey, prefs) {
    const sanitizedKey = privateKey.replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64);
    const users = loadUsers();
    if (!users[sanitizedKey]) return false;
    if (prefs.defaultLang) {
        users[sanitizedKey].defaultLang = String(prefs.defaultLang).slice(0, 5);
    }
    saveUsers(users);
    return true;
}

function incrementQueryCount(privateKey) {
    const sanitizedKey = privateKey.replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64);
    const users = loadUsers();
    if (!users[sanitizedKey]) return;
    users[sanitizedKey].queriesUsed = (users[sanitizedKey].queriesUsed || 0) + 1;
    saveUsers(users);
}

function updateUserQuotaCache(privateKey, info) {
    const sanitizedKey = privateKey.replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64);
    const users = loadUsers();
    if (!users[sanitizedKey]) return;
    if (info.balance != null) users[sanitizedKey].cachedBalance = info.balance;
    if (info.freeQueries != null) users[sanitizedKey].cachedFreeQueries = info.freeQueries;
    saveUsers(users);
}

function getUserStats(privateKey) {
    const sanitizedKey = privateKey.replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64);
    const users = loadUsers();
    const u = users[sanitizedKey];
    if (!u) return { queriesUsed: 0, defaultLang: 'en', cachedBalance: null, cachedFreeQueries: null };
    const used = u.queriesUsed || 0;
    return {
        queriesUsed: used,
        defaultLang: u.defaultLang || 'en',
        cachedBalance: u.cachedBalance ?? null,
        cachedFreeQueries: u.cachedFreeQueries ?? null
    };
}

module.exports = { getUserByKey, addUser, removeUser, toggleUser, loadUsers, getUsers, updateUser, regenerateUserKey, updateUserPreferences, incrementQueryCount, getUserStats, updateUserQuotaCache };
