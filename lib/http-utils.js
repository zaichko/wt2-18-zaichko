const MAX_BODY_SIZE = 10 * 1024; // 10 KB

async function readBody(req) {
    let chunks = [];
    let size = 0;

    for await (const chunk of req) {
        size += chunk.length;

        if (size > MAX_BODY_SIZE) {
            req.resume();

            const error = new Error('Request body too large');
            error.statusCode = 413;

            throw error;
        }

        chunks.push(chunk);
    }

    return Buffer.concat(chunks).toString('utf-8');
}


function parseQuery(req) {
    const url = new URL(req.url, 'http://localhost');

    return url.searchParams;
}


function sendHtml(res, html, statusCode = 200) {
    res.writeHead(statusCode, {
        'Content-Type': 'text/html; charset=utf-8'
    });

    res.end(html);
}


function sendJson(res, data, statusCode = 200) {
    res.writeHead(statusCode, {
        'Content-Type': 'application/json; charset=utf-8'
    });

    res.end(JSON.stringify(data));
}


function getContentType(req) {
    return req.headers['content-type']?.split(';')[0].trim();
}

module.exports = { readBody, parseQuery, sendHtml, sendJson, getContentType };
