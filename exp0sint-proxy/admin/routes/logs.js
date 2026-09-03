const express = require('express');
const router = express.Router();
const fs = require('fs');
const { requireAdmin } = require('../../middleware/adminLockout');
const paths = require('../../utils/dataPaths');

function readLogs() {
    const logsPath = paths.logsPath();
    if (!fs.existsSync(logsPath)) return [];
    try { return JSON.parse(fs.readFileSync(logsPath, 'utf8')); } catch (e) { return []; }
}

router.get('/', requireAdmin, (req, res) => {
    try {
        let logs = readLogs();
        const { status, path: pathFilter, limit } = req.query;

        if (status === 'error') logs = logs.filter(l => l.status >= 400);
        else if (status === 'ok') logs = logs.filter(l => l.status < 400);

        if (pathFilter) {
            const pf = String(pathFilter).toLowerCase();
            logs = logs.filter(l => l.url && l.url.toLowerCase().includes(pf));
        }

        const max = Math.min(parseInt(limit) || 200, 500);
        res.json(logs.slice(0, max));
    } catch (e) {
        res.status(500).json({ error: 'Failed to read logs' });
    }
});

router.delete('/', requireAdmin, (req, res) => {
    try {
        fs.writeFileSync(paths.logsPath(), '[]');
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Failed to clear logs' });
    }
});

module.exports = router;
