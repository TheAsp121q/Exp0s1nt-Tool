const express = require('express');
const router = express.Router();
const { requireAdmin } = require('../../middleware/adminLockout');
const { exportBase64 } = require('../../utils/persistStore');

router.get('/export', requireAdmin, (req, res) => {
    try {
        const data = exportBase64();
        res.json({
            PERSIST_DATA: data,
            hint: 'Paste PERSIST_DATA into Render environment variables to survive redeploys.'
        });
    } catch (e) {
        res.status(500).json({ error: 'Export failed' });
    }
});

module.exports = router;
