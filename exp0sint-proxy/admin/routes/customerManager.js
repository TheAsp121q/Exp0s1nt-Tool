const express = require('express');
const { checkAuth } = require('./adminAuth');
const router = express.Router();

router.use(checkAuth);

router.get('/', (req, res) => {
    res.json([
        { ip: '192.168.1.100', requests: 450, status: 'Active' },
        { ip: '10.0.0.5', requests: 120, status: 'Active' }
    ]);
});

module.exports = router;
