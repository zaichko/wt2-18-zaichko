import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let writeQueue = Promise.resolve();


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, '../data');

const filePath = path.join(dataDir, 'history.json');


async function readHistory() {
    try {
        const data = await readFile(filePath, 'utf-8');
        const history = JSON.parse(data);

        if (!Array.isArray(history)) {
            throw new Error('Invalid history format');
        }

        return history;

    } catch (error) {
        if (error.code === 'ENOENT') {
            return [];
        }

        throw error;
    }
}


function saveCalculation(input, result) {
    writeQueue = writeQueue.catch(() => {}).then(async () => {
        const history = await readHistory();

        const newEntry = {
            id: randomUUID(),
            input,
            result,
            createdAt: new Date().toISOString()
        };

        history.push(newEntry);

        await mkdir(dataDir, { recursive: true });
        await writeFile(filePath, JSON.stringify(history, null, 2));
    });

    return writeQueue;
}


async function getLastCalculations(limit = 10) {
    const history = await readHistory();

    return history.slice(-limit).reverse();
}


async function clearHistory() {
    writeQueue = writeQueue.catch(() => {}).then(async () => {
        await mkdir(dataDir, { recursive: true });
        await writeFile(filePath, JSON.stringify([]));
    });

    return writeQueue;
}