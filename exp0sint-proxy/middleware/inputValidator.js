const { body } = require('express-validator');
const { getConfig } = require('../utils/configStore');
const { ALLOWED_LANGS } = require('../utils/leakosint');

const inputValidator = [
    body('request')
        .trim()
        .notEmpty()
        .custom((value) => {
            const max = getConfig().MAX_QUERY_LENGTH || 500;
            if (value.length > max) throw new Error(`Query too long (max ${max})`);
            return true;
        }),
    body('limit')
        .optional()
        .isInt()
        .toInt()
        .custom((value) => {
            const max = getConfig().MAX_RESULT_LIMIT || 500;
            if (value < 100 || value > max) throw new Error(`Limit must be 100-${max}`);
            return true;
        }),
    body('lang')
        .optional()
        .trim()
        .custom((value) => {
            if (!value) return true;
            const clean = String(value).replace(/[^a-z]/gi, '').slice(0, 5).toLowerCase();
            if (!ALLOWED_LANGS.includes(clean)) throw new Error('Invalid language');
            return true;
        })
];

module.exports = inputValidator;
