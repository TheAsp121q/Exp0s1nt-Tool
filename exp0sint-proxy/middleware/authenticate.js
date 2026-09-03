const authenticate = (req, res, next) => {
    const clientKey = req.header('X-Client-Key');
    const secretKey = process.env.CLIENT_SECRET_KEY;

    if (!clientKey || clientKey !== secretKey) {
        return res.status(401).json({ error: 'Think careful about what you\\'re doing skid!' });
    }

    next();
};

module.exports = authenticate;
