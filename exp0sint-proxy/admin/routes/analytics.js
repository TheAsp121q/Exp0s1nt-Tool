const express = require('express');
const router = express.Router();
const fs = require('fs');
const { requireAdmin } = require('../../middleware/adminLockout');
const { getUsers } = require('../../utils/userStore');
const { getConfig } = require('../../utils/configStore');
const paths = require('../../utils/dataPaths');

router.get('/', requireAdmin, (req, res) => {
    try {
        const users = getUsers();
        const totalUsers = users.length;
        const activeUsers = users.filter(u => u.active).length;
        const config = getConfig();
        const historyPath = paths.conversationsPath();
        const logsPath = paths.logsPath();

        let totalQueries = 0;
        let topUsers = [];
        if (fs.existsSync(historyPath)) {
            const hist = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
            const nameMap = {};
            users.forEach(u => { nameMap[u.fullKey] = u.name; });

            topUsers = Object.entries(hist)
                .map(([key, chats]) => ({
                    name: nameMap[key] || 'Unknown',
                    key: key.slice(0, 8) + '...',
                    count: chats.length,
                    lastQuery: chats[0]?.query || '-',
                    lastActive: chats[0]?.timestamp || null
                }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 5);

            totalQueries = Object.values(hist).reduce((acc, chats) => acc + chats.length, 0);
        }

        let requestsToday = 0;
        let recentErrors = 0;
        let avgResponseMs = 0;
        let searchesToday = 0;
        if (fs.existsSync(logsPath)) {
            const logs = JSON.parse(fs.readFileSync(logsPath, 'utf8'));
            const today = new Date().toISOString().split('T')[0];
            const todayLogs = logs.filter(l => l.timestamp && l.timestamp.startsWith(today));
            requestsToday = todayLogs.length;
            searchesToday = todayLogs.filter(l => l.url && l.url.includes('/search')).length;
            recentErrors = logs.filter(l => l.status >= 400).length;
            const durations = logs.filter(l => l.durationMs).map(l => l.durationMs);
            if (durations.length) {
                avgResponseMs = Math.round(durations.reduce((a, b) => a + b, 0) / durations.length);
            }
        }

        res.json({
            summary: {
                totalUsers,
                activeUsers,
                disabledUsers: totalUsers - activeUsers,
                totalQueries,
                requestsToday,
                searchesToday,
                recentErrors,
                avgResponseMs,
                globalRateLimit: config.RATE_LIMIT_GLOBAL_PER_MINUTE,
                ipRateLimit: config.RATE_LIMIT_PER_IP_PER_MINUTE
            },
            topUsers
        });
    } catch (e) {
        res.status(500).json({ error: 'Failed to calculate analytics' });
    }
});

module.exports = router;
