const errorHandler = (err, req, res, next) => {
    console.error(`[ERROR] ${new Date().toISOString()} | ${req.ip} | ${req.method} ${req.originalUrl} | ${err.message}`);

    if (res.headersSent) {
        return next(err);
    }

    if (err.message === 'Not allowed by CORS') {
        return res.status(403).json({ error: 'Origin not allowed.' });
    }

    res.status(500).json({
        error: 'An internal server error occurred processing your request.'
    });
};

module.exports = errorHandler;
