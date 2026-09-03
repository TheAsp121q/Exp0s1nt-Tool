const rateLimit = require('express-rate-limit');
const { getConfig } = require('../utils/configStore');

function readLimit(key, fallback) {
    const conf = getConfig();
    const val = parseInt(conf[key], 10);
    return Number.isFinite(val) && val > 0 ? val : fallback;
}

const globalLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: (req, res) => readLimit('RATE_LIMIT_GLOBAL_PER_MINUTE', 1000),
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.method === 'OPTIONS',
    message: { error: 'Global rate limit exceeded' }
});

const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: (req, res) => readLimit('RATE_LIMIT_PER_IP_PER_MINUTE', 30),
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.method === 'OPTIONS',
    message: { error: 'Too many requests from this IP' }
});

module.exports = {
    globalLimiter,
    apiLimiter
};
