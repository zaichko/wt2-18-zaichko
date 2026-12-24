'use strict';

function logger(req, res, next) {
    const started = process.hrtime.bigint();
    const url = req.originalUrl;

    res.on('finish', () => {
        const ms = Number(process.hrtime.bigint() - started) / 1e6;
        console.log(`${new Date().toISOString()} ${req.method} ${url} ${res.statusCode} ${ms.toFixed(1)}ms`);
    });

    next();
}

module.exports = logger;
