const express = require('express');
const fs = require('fs');
const privateKeyAuth = require('../middleware/privateKeyAuth');
const paths = require('../utils/dataPaths');
const { snapshot } = require('../utils/persistStore');
const { sanitizeResponse } = require('../utils/leakosint');

const router = express.Router();

function loadDb() {
    const dataPath = paths.conversationsPath();
    if (!fs.existsSync(dataPath)) return {};
    try { return JSON.parse(fs.readFileSync(dataPath, 'utf8')); } catch (e) { return {}; }
}

function saveDb(db) {
    paths.ensureDataDir();
    fs.writeFileSync(paths.conversationsPath(), JSON.stringify(db, null, 2));
    snapshot();
}

router.get('/', privateKeyAuth, (req, res, next) => {
    try {
        const db = loadDb();
        const history = (db[req.user.key] || []).map(item => ({
            ...item,
            result: item.result ? sanitizeResponse(item.result) : item.result
        }));
        res.json(history);
    } catch (err) {
        next(err);
    }
});

router.delete('/', privateKeyAuth, (req, res) => {
    const db = loadDb();
    const count = (db[req.user.key] || []).length;
    if (db[req.user.key]) delete db[req.user.key];
    saveDb(db);
    res.json({ success: true, cleared: count });
});

router.delete('/:id', privateKeyAuth, (req, res) => {
    const db = loadDb();
    const key = req.user.key;
    if (!db[key]) return res.json({ success: true, cleared: 0 });

    const before = db[key].length;
    db[key] = db[key].filter(item => item.id !== req.params.id);
    const removed = before - db[key].length;
    if (!db[key].length) delete db[key];
    saveDb(db);
    res.json({ success: true, cleared: removed });
});

module.exports = router;
