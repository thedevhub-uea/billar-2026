import { host } from './host.mjs';
import process from 'node:process';
const server = await host({ port: 4197, serve: true });
console.info('http://' + server.address);
process.once('SIGINT', () => void server.close());
