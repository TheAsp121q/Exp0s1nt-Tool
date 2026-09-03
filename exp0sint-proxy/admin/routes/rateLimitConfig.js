const express = require('express');
const router = express.Router();
const { requireAdmin } = require('../../middleware/adminLockout');
const { getConfig, saveConfig } = require('../../utils/configStore');

router.get('/', requireAdmin, (req, res) => {
    res.json(getConfig());
});

router.post('/', requireAdmin, (req, res) => {
    const {
        RATE_LIMIT_PER_IP_PER_MINUTE,
        RATE_LIMIT_GLOBAL_PER_MINUTE,
        MAX_QUERY_LENGTH,
        MAX_RESULT_LIMIT
    } = req.body;

    const conf = getConfig();

    if (RATE_LIMIT_PER_IP_PER_MINUTE) {
        conf.RATE_LIMIT_PER_IP_PER_MINUTE = Math.max(5, Math.min(500, parseInt(RATE_LIMIT_PER_IP_PER_MINUTE) || 30));
    }
    if (RATE_LIMIT_GLOBAL_PER_MINUTE) {
        conf.RATE_LIMIT_GLOBAL_PER_MINUTE = Math.max(50, Math.min(10000, parseInt(RATE_LIMIT_GLOBAL_PER_MINUTE) || 1000));
    }
    if (MAX_QUERY_LENGTH) {
        conf.MAX_QUERY_LENGTH = Math.max(50, Math.min(2000, parseInt(MAX_QUERY_LENGTH) || 500));
    }
    if (MAX_RESULT_LIMIT) {
        conf.MAX_RESULT_LIMIT = Math.max(100, Math.min(1000, parseInt(MAX_RESULT_LIMIT) || 500));
    }

    saveConfig(conf);
    res.json({ success: true, config: conf });
});

module.exports = router;
