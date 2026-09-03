const express = require('express');
const { validationResult } = require('express-validator');
const fs = require('fs');
const privateKeyAuth = require('../middleware/privateKeyAuth');
const inputValidator = require('../middleware/inputValidator');
const paths = require('../utils/dataPaths');
const { snapshot } = require('../utils/persistStore');
const { callApi, sanitizeResponse, normalizeLang, extractAccountInfo } = require('../utils/leakosint');
const { incrementQueryCount, updateUserQuotaCache } = require('../utils/userStore');

const router = express.Router();

function loadConversations() {
    const dataPath = paths.conversationsPath();
    if (!fs.existsSync(dataPath)) return {};
    try { return JSON.parse(fs.readFileSync(dataPath, 'utf8')); } catch (e) { return {}; }
}

function saveConversations(db) {
    paths.ensureDataDir();
    fs.writeFileSync(paths.conversationsPath(), JSON.stringify(db, null, 2));
    snapshot();
}

router.post('/', privateKeyAuth, inputValidator, async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Invalid input parameters' });
    }

    try {
        let { request, limit, lang } = req.body;

        limit = parseInt(limit, 10);
        if (isNaN(limit) || limit < 100) limit = 100;
        if (limit > 500) limit = 500;

        const resolvedLang = normalizeLang(lang, 'en');
        const leakosintToken = req.user.leakosintApiKey;

        if (!leakosintToken) {
            return res.status(500).json({ error: 'API configuration missing for this user.' });
        }

        const raw = await callApi(leakosintToken, request, limit, resolvedLang);
        const quota = extractAccountInfo(raw);
        updateUserQuotaCache(req.user.key, quota);
        const data = sanitizeResponse(raw);
        const hasResults = raw && typeof raw === 'object' && (raw.List || (raw.NumOfResults && raw.NumOfResults > 0));

        if (data.error && !hasResults) {
            return res.status(402).json({ error: data.error });
        }

        incrementQueryCount(req.user.key);

        const db = loadConversations();
        const userKey = req.user.key;
        if (!db[userKey]) db[userKey] = [];
        db[userKey].unshift({
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
            query: request,
            limit: limit,
            lang: resolvedLang,
            result: data
        });
        if (db[userKey].length > 50) db[userKey].pop();
        saveConversations(db);

        res.json(data);
    } catch (err) {
        if (err.response && err.response.data) {
            const sanitized = sanitizeResponse(err.response.data);
            if (sanitized.error) {
                return res.status(402).json({ error: sanitized.error });
            }
            return res.status(502).json({ error: 'Upstream service error.' });
        }
        if (err.code === 'ECONNABORTED') {
            return res.status(504).json({ error: 'Request timeout.' });
        }
        next(err);
    }
});

module.exports = router;
