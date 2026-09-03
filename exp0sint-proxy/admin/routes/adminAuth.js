const express = require('express');
const router = express.Router();
const adminLockout = require('../../middleware/adminLockout');

router.post('/login', adminLockout, (req, res) => {
    const { username, password } = req.body || {};

    if (!username || !password) {
        const remaining = req.recordFailedAttempt();
        return res.status(400).json({ error: 'Credentials required.', remaining });
    }

    const validUser = username === process.env.ADMIN_USERNAME;
    const validPass = password === process.env.ADMIN_PASSWORD;

    if (!validUser || !validPass) {
        const remaining = req.recordFailedAttempt();
        if (remaining <= 0) {
            return res.status(403).json({ error: 'IP blocked. Too many failed attempts.' });
        }
        return res.status(401).json({ error: 'Think careful about what you\\'re doing skid!', remaining });
    }

    req.resetAttempts();
    req.session.isAdmin = true;
    req.session.adminAt = Date.now();
    res.json({ success: true });
});

router.post('/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

router.get('/status', (req, res) => {
    const timeout = (process.env.ADMIN_SESSION_TIMEOUT_MINUTES || 30) * 60000;
    const valid = req.session.isAdmin && (Date.now() - req.session.adminAt) < timeout;
    res.json({ authenticated: !!valid });
});

module.exports = router;

module.exports.checkAuth = (req, res, next) => {
    const timeout = (process.env.ADMIN_SESSION_TIMEOUT_MINUTES || 30) * 60000;
    const valid = req.session.isAdmin && (Date.now() - req.session.adminAt) < timeout;
    if (valid) return next();
    res.status(401).json({ error: 'Think careful about what you\\'re doing skid!' });
};
