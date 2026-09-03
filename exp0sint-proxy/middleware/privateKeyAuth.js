const { getUserByKey } = require('../utils/userStore');

const privateKeyAuth = (req, res, next) => {
    const privateKey = req.header('X-Private-Key');

    if (!privateKey) {
        return res.status(401).json({ error: "Think careful about what you're doing skid!" });
    }

    const user = getUserByKey(privateKey);

    if (!user) {
        return res.status(401).json({ error: "Think careful about what you're doing skid!" });
    }

    if (!user.active) {
        return res.status(403).json({ error: 'Your access key has been disabled.' });
    }

    req.user = user;
    next();
};

module.exports = privateKeyAuth;
