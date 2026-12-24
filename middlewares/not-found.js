'use strict';

const { NotFoundError } = require('../lib/errors');

// The error handler decides between an HTML page and JSON.
function notFound(req, res, next) {
    next(new NotFoundError('Page not found'));
}

module.exports = notFound;
