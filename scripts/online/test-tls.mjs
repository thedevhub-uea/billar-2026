import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
export function testTls(dir) {
  const ssl = (...args) => execFileSync('openssl', args, { cwd: dir, stdio: 'ignore' });
  try {
    ssl(
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-days',
      '1',
      '-keyout',
      'ca.key',
      '-out',
      'ca.pem',
      '-subj',
      '/CN=Pocket ephemeral QA',
      '-addext',
      'basicConstraints=critical,CA:TRUE',
      '-addext',
      'keyUsage=critical,keyCertSign,cRLSign',
    );
    ssl(
      'req',
      '-new',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-keyout',
      'leaf.key',
      '-out',
      'request.pem',
      '-subj',
      '/CN=localhost',
    );
    writeFileSync(
      join(dir, 'ext.cnf'),
      'subjectAltName=IP:127.0.0.1,DNS:localhost\nextendedKeyUsage=serverAuth\nbasicConstraints=critical,CA:FALSE\n',
    );
    ssl(
      'x509',
      '-req',
      '-in',
      'request.pem',
      '-CA',
      'ca.pem',
      '-CAkey',
      'ca.key',
      '-CAcreateserial',
      '-out',
      'leaf.pem',
      '-days',
      '1',
      '-extfile',
      'ext.cnf',
    );
    return {
      key: readFileSync(join(dir, 'leaf.key')),
      cert: readFileSync(join(dir, 'leaf.pem')),
      ca: readFileSync(join(dir, 'ca.pem')),
      minVersion: 'TLSv1.2',
    };
  } finally {
    for (const key of ['ca.key', 'leaf.key']) rmSync(join(dir, key), { force: true });
  }
}
export function trust(firefox, dir, name) {
  const profile = join(dir, name);
  execFileSync(
    'python',
    ['-B', 'scripts/online/test-trust.py', firefox.executablePath(), profile, join(dir, 'ca.pem')],
    { stdio: 'inherit' },
  );
  return profile;
}
