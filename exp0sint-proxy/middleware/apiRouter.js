const express = require('express');
const authenticate = require('./authenticate');
const rateLimiter = require('./rateLimiter');

const healthRoutes = require('../routes/health');
const authRoutes = require('../routes/auth');
const searchRoutes = require('../routes/search');
const historyRoutes = require('../routes/history');

const router = express.Router();

router.use('/health', healthRoutes);

const secured = express.Router();
secured.use(authenticate);
secured.use('/auth', rateLimiter.apiLimiter, authRoutes);
secured.use('/search', rateLimiter.apiLimiter, searchRoutes);
secured.use('/history', rateLimiter.apiLimiter, historyRoutes);

router.use(secured);

router.use((req, res) => {
    res.status(404).json({ error: 'API route not found.' });
});

module.exports = router;
