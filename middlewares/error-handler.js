'use strict';

const STATUS_BY_NAME = { ValidationError: 400, NotFoundError: 404, ConflictError: 409 };
const TITLES = {
    400: 'BadRequest', 404: 'NotFound', 409: 'Conflict', 413: 'PayloadTooLarge', 500: 'InternalServerError',
};

function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);

    // err.status is set by Express itself, for example 413 from the body parser.
    const status = STATUS_BY_NAME[err.name] ?? (err.status >= 400 && err.status < 500 ? err.status : 500);
    if (status === 500) console.error(err.stack);
    const message = status === 500 ? 'Something went wrong on the server' : err.message;

    if (req.originalUrl.startsWith('/api/')) {
        const body = { error: err.name === 'ValidationError' ? 'ValidationError' : TITLES[status] ?? 'Error' };
        if (err.details) body.details = err.details;
        else body.message = message;
        return res.status(status).json(body);
    }

    // A route with a form sets res.locals.form: show the form again with the
    // entered values instead of a separate error page.
    const { form } = res.locals;
    if (form && err.details) {
        return res.status(status).render(form.view, {
            ...form.locals,
            values: { ...(req.method === 'GET' ? req.query : req.body) },
            errors: err.details,
        });
    }

    res.status(status).render('error', { status, message });
}

module.exports = errorHandler;
