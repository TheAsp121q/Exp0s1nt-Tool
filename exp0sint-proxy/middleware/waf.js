const sanitizeUrl = (url) => url.replace(/[^a-zA-Z0-9-._~:/?#\[\]@!$&'()*+,;=]/g, '');

const waf = (req, res, next) => {
    const maliciousPatterns = [
        /(\b(select|update|delete|insert|drop|alter)\b)/i,
        /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
        /__proto__|constructor|prototype/g
    ];

    const fullPath = sanitizeUrl(req.originalUrl || req.url);
    if (/(\.\.\/|\.\.\\)/.test(fullPath)) {
        return res.status(403).json({ error: "Think careful about what you're doing skid!" });
    }

    const queryStr = JSON.stringify(req.query || {});
    const body = req.body || {};
    const metaBody = { ...body };
    delete metaBody.request;
    const metaStr = JSON.stringify(metaBody);

    for (const pattern of maliciousPatterns) {
        if (pattern.test(metaStr) || pattern.test(queryStr)) {
            console.warn(`[WAF] Blocked request from ${req.ip} | ${req.method} ${fullPath}`);
            return res.status(403).json({ error: "Think careful about what you're doing skid!" });
        }
    }

    next();
};

module.exports = waf;
