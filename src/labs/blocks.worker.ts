import { buildings } from './blocks';
self.onmessage = ({ data: { id, input } }) => self.postMessage({ id, output: buildings(input) });
