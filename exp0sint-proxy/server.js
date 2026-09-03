require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const session = require('express-session');
const cookieParser = require('cookie-parser');

const waf = require('./middleware/waf');
const corsGuard = require('./middleware/corsGuard');
const rateLimiter = require('./middleware/rateLimiter');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./utils/errorHandler');
const apiRouter = require('./middleware/apiRouter');
const adminRouter = require('./middleware/adminRouter');
const { bootstrap } = require('./utils/persistStore');

const app = express();
const PORT = process.env.PORT || 3000;

bootstrap();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:"],
            connectSrc: ["'self'", process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : []]
        }
    },
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    frameguard: { action: 'deny' },
    hidePoweredBy: true,
    hsts: true,
    noSniff: true,
    referrerPolicy: { policy: 'no-referrer' },
    xssFilter: true
}));

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(session({
    secret: process.env.ADMIN_SESSION_SECRET || 'change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: (parseInt(process.env.ADMIN_SESSION_TIMEOUT_MINUTES) || 30) * 60000
    }
}));

app.use(cors(corsGuard));

app.get('/', (req, res) => {
    res.status(200).json({ status: 'Exp0sint Proxy Online', version: '3.0' });
});

app.use('/api', requestLogger, waf, rateLimiter.globalLimiter, apiRouter);
app.use('/admin/api', adminRouter);

app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'admin', 'dashboard.html')));
app.get('/admin/', (req, res) => res.sendFile(path.join(__dirname, 'admin', 'dashboard.html')));
app.use('/admin', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/routes')) {
        return res.status(404).json({ error: 'Not found' });
    }
    next();
});
app.use('/admin', express.static(path.join(__dirname, 'admin'), { index: false }));

app.use(errorHandler);

app.listen(PORT, () => console.log(`[SYS] Proxy server online on port ${PORT}`));
