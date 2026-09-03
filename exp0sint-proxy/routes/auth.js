const express = require('express');
const router = express.Router();
const { getUserByKey } = require('../utils/userStore');

router.post('/', (req, res) => {
    const { privateKey } = req.body || {};

    if (!privateKey || typeof privateKey !== 'string') {
        return res.status(400).json({ error: 'Private key required.' });
    }

    const sanitized = privateKey.replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 64);

    if (sanitized.length < 8) {
        return res.status(401).json({ error: 'Invalid key format.' });
    }

    const user = getUserByKey(sanitized);

    if (!user) {
        return res.status(401).json({ error: 'Invalid private key.' });
    }

    if (!user.active) {
        return res.status(403).json({ error: 'Your access has been disabled.' });
    }

    res.json({ success: true, name: user.name, defaultLang: user.defaultLang || 'en' });
});

module.exports = router;
