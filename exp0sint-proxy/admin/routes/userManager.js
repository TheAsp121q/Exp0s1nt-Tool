const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const router = express.Router();
const { checkAuth } = require('./adminAuth');
const { loadUsers, addUser, removeUser, toggleUser, updateUser, regenerateUserKey } = require('../../utils/userStore');
const paths = require('../../utils/dataPaths');
const { snapshot } = require('../../utils/persistStore');

function loadHistory() {
    const historyPath = paths.conversationsPath();
    if (!fs.existsSync(historyPath)) return {};
    try { return JSON.parse(fs.readFileSync(historyPath, 'utf8')); } catch (e) { return {}; }
}

function saveHistory(db) {
    paths.ensureDataDir();
    fs.writeFileSync(paths.conversationsPath(), JSON.stringify(db, null, 2));
    snapshot();
}

router.use(checkAuth);

router.get('/', (req, res) => {
    const users = loadUsers();
    const history = loadHistory();
    const sanitized = Object.entries(users).map(([key, data]) => {
        const chats = history[key] || [];
        const lastChat = chats[0];
        return {
            key: key.slice(0, 4) + '...' + key.slice(-4),
            fullKey: key,
            name: data.name,
            active: data.active,
            createdAt: data.createdAt,
            note: data.note || '',
            queryCount: chats.length,
            lastActive: lastChat ? lastChat.timestamp : null,
            apiKeyMasked: (data.leakosintApiKey || '').slice(0, 4) + '...' + (data.leakosintApiKey || '').slice(-4)
        };
    });
    res.json(sanitized);
});

router.post('/add', (req, res) => {
    const { name, privateKey, leakosintApiKey } = req.body || {};

    if (!name || !leakosintApiKey) {
        return res.status(400).json({ error: 'Name and Leakosint API key are required.' });
    }

    const sanitizedName = String(name).replace(/[<>"'&]/g, '').slice(0, 64);
    const sanitizedKey = privateKey
        ? String(privateKey).replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64)
        : 'xp0-' + crypto.randomBytes(12).toString('hex');
    const sanitizedApiKey = String(leakosintApiKey).replace(/[^a-zA-Z0-9:\-_]/g, '').slice(0, 128);

    if (sanitizedKey.length < 8) {
        return res.status(400).json({ error: 'Private key must be at least 8 characters.' });
    }

    const users = loadUsers();
    if (users[sanitizedKey]) {
        return res.status(409).json({ error: 'Private key already exists.' });
    }

    const key = addUser(sanitizedName, sanitizedKey, sanitizedApiKey);
    res.json({ success: true, key });
});

router.post('/generate-key', (req, res) => {
    const key = 'xp0-' + crypto.randomBytes(12).toString('hex');
    res.json({ key });
});

router.post('/update', (req, res) => {
    const { privateKey, name, leakosintApiKey, note } = req.body || {};
    if (!privateKey) return res.status(400).json({ error: 'privateKey required.' });

    const ok = updateUser(String(privateKey), {
        name: name || undefined,
        leakosintApiKey: leakosintApiKey || undefined,
        note: note !== undefined ? note : undefined
    });
    if (!ok) return res.status(404).json({ error: 'User not found.' });
    res.json({ success: true });
});

router.post('/regenerate-key', (req, res) => {
    const { privateKey } = req.body || {};
    if (!privateKey) return res.status(400).json({ error: 'privateKey required.' });

    const newKey = regenerateUserKey(String(privateKey));
    if (!newKey) return res.status(404).json({ error: 'User not found.' });
    res.json({ success: true, newKey });
});

router.post('/clear-history', (req, res) => {
    const { privateKey } = req.body || {};
    if (!privateKey) return res.status(400).json({ error: 'privateKey required.' });

    const sanitized = String(privateKey).replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64);
    const db = loadHistory();
    if (!db[sanitized]) return res.json({ success: true, cleared: 0 });

    const count = db[sanitized].length;
    delete db[sanitized];
    saveHistory(db);
    res.json({ success: true, cleared: count });
});

router.post('/remove', (req, res) => {
    const { privateKey } = req.body || {};
    if (!privateKey) return res.status(400).json({ error: 'privateKey required.' });
    removeUser(String(privateKey).replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64));
    res.json({ success: true });
});

router.post('/toggle', (req, res) => {
    const { privateKey, active } = req.body || {};
    if (!privateKey) return res.status(400).json({ error: 'privateKey required.' });
    toggleUser(String(privateKey).replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64), !!active);
    res.json({ success: true });
});

module.exports = router;
