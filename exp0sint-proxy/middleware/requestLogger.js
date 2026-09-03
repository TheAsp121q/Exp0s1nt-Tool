const fs = require('fs');
const paths = require('../utils/dataPaths');

const requestLogger = (req, res, next) => {
    const start = Date.now();
    const loggedPath = req.originalUrl || req.url;

    res.on('finish', () => {
        const duration = Date.now() - start;
        const queryLen = req.body && req.body.request ? req.body.request.length : 0;

        const logEntry = {
            timestamp: new Date().toISOString(),
            ip: req.ip,
            method: req.method,
            url: loggedPath,
            status: res.statusCode,
            queryLen: queryLen,
            durationMs: duration
        };

        console.log(`[${logEntry.timestamp}] ${logEntry.ip} | ${logEntry.method} ${logEntry.url} | ${logEntry.status} | ${logEntry.durationMs}ms`);

        try {
            paths.ensureDataDir();
            const logsPath = paths.logsPath();
            let logs = [];
            if (fs.existsSync(logsPath)) {
                logs = JSON.parse(fs.readFileSync(logsPath, 'utf8'));
            }
            logs.unshift(logEntry);
            if (logs.length > 200) logs = logs.slice(0, 200);
            fs.writeFileSync(logsPath, JSON.stringify(logs, null, 2));
        } catch (e) {
            console.error('[SYS] Failed to write log:', e.message);
        }
    });
    next();
};

module.exports = requestLogger;
