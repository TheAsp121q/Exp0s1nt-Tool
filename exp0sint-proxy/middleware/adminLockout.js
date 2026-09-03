const ipLockouts = {};
const MAX_ATTEMPTS = 2;
const LOCKOUT_MS = 24 * 60 * 60 * 1000;

function getClientIP(req) {
    return req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip;
}

const adminLockout = (req, res, next) => {
    const ip = getClientIP(req);

    if (ipLockouts[ip] && ipLockouts[ip].locked) {
        const elapsed = Date.now() - ipLockouts[ip].lockedAt;
        if (elapsed < LOCKOUT_MS) {
            return res.status(403).json({ error: 'IP blocked. Too many failed brain cells you have skiddo! haha.' });
        }
        delete ipLockouts[ip];
    }

    req.recordFailedAttempt = () => {
        if (!ipLockouts[ip]) ipLockouts[ip] = { count: 0 };
        ipLockouts[ip].count += 1;
        if (ipLockouts[ip].count >= MAX_ATTEMPTS) {
            ipLockouts[ip].locked = true;
            ipLockouts[ip].lockedAt = Date.now();
        }
        return MAX_ATTEMPTS - ipLockouts[ip].count;
    };

    req.resetAttempts = () => {
        delete ipLockouts[ip];
    };

    next();
};

const requireAdmin = (req, res, next) => {
    const timeout = (parseInt(process.env.ADMIN_SESSION_TIMEOUT_MINUTES) || 30) * 60000;
    const valid = req.session?.isAdmin && (Date.now() - req.session.adminAt) < timeout;
    if (valid) return next();
    res.status(401).json({ error: "Think careful about what you're doing skid!" });
};

module.exports = adminLockout;
module.exports.requireAdmin = requireAdmin;
