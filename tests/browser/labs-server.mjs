import { createServer } from 'node:http';
import sirv from 'sirv';
createServer(sirv('.ignite', { dev: true })).listen(4189, '127.0.0.1');
