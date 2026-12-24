'use strict';

// Domain errors. They carry no HTTP status: the error handler maps them.

class ValidationError extends Error {
    constructor(details) {
        super(Object.values(details).join('. '));
        this.name = 'ValidationError';
        this.details = details;
    }
}

class NotFoundError extends Error {
    constructor(message) {
        super(message);
        this.name = 'NotFoundError';
    }
}

class ConflictError extends Error {
    constructor(details) {
        super(Object.values(details).join('. '));
        this.name = 'ConflictError';
        this.details = details;
    }
}

module.exports = { ValidationError, NotFoundError, ConflictError };
