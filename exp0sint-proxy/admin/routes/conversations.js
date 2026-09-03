const express = require('express');
const router = express.Router();
const fs = require('fs');
const { requireAdmin } = require('../../middleware/adminLockout');
const { getUsers } = require('../../utils/userStore');
const paths = require('../../utils/dataPaths');
const { snapshot } = require('../../utils/persistStore');

router.get('/', requireAdmin, (req, res) => {
    try {
        const historyPath = paths.conversationsPath();
        if (!fs.existsSync(historyPath)) {
            return res.json([]);
        }
        const hist = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
        const users = getUsers();

        const keyToName = {};
        users.forEach(u => { keyToName[u.fullKey] = u.name; });

        const { user: userFilter, q: queryFilter } = req.query;
        const allConversations = [];

        Object.keys(hist).forEach(privateKey => {
            if (userFilter && privateKey !== userFilter) return;

            const customerName = keyToName[privateKey] || 'Unknown / Deleted';
            const userChats = hist[privateKey];

            userChats.forEach(chat => {
                if (queryFilter && !chat.query.toLowerCase().includes(String(queryFilter).toLowerCase())) return;
                allConversations.push({
                    customer: customerName,
                    privateKey,
                    privateKeyMasked: privateKey.slice(0, 8) + '...',
                    query: chat.query,
                    limit: chat.limit,
                    lang: chat.lang,
                    timestamp: chat.timestamp,
                    result: chat.result
                });
            });
        });

        allConversations.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        res.json(allConversations.slice(0, 500));
    } catch (e) {
        res.status(500).json({ error: 'Failed to read conversations' });
    }
});

router.delete('/', requireAdmin, (req, res) => {
    try {
        const historyPath = paths.conversationsPath();
        const { privateKey } = req.body || {};
        if (!privateKey) {
            fs.writeFileSync(historyPath, '{}');
            snapshot();
            return res.json({ success: true, cleared: 'all' });
        }
        const sanitized = String(privateKey).replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64);
        const hist = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
        const count = hist[sanitized]?.length || 0;
        delete hist[sanitized];
        fs.writeFileSync(historyPath, JSON.stringify(hist, null, 2));
        snapshot();
        res.json({ success: true, cleared: count });
    } catch (e) {
        res.status(500).json({ error: 'Failed to clear conversations' });
    }
});

module.exports = router;
