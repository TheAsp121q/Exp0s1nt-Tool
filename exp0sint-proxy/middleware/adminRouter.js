const express = require('express');
const { requireAdmin } = require('./adminLockout');

const adminAuth = require('../admin/routes/adminAuth');
const userManager = require('../admin/routes/userManager');
const apiKeyManager = require('../admin/routes/apiKeyManager');
const rateLimitConfig = require('../admin/routes/rateLimitConfig');
const analytics = require('../admin/routes/analytics');
const logs = require('../admin/routes/logs');
const conversations = require('../admin/routes/conversations');
const persist = require('../admin/routes/persist');

const router = express.Router();

router.use('/auth', adminAuth);

const secured = express.Router();
secured.use(requireAdmin);
secured.use('/users', userManager);
secured.use('/keys', apiKeyManager);
secured.use('/limits', rateLimitConfig);
secured.use('/analytics', analytics);
secured.use('/logs', logs);
secured.use('/conversations', conversations);
secured.use('/persist', persist);

router.use(secured);

router.use((req, res) => {
    res.status(404).json({ error: 'Admin API route not found.' });
});

module.exports = router;
