#!/usr/bin/env node
// Pemakaian: npm run hash-password -- "password-anda"
import { randomBytes, scryptSync } from 'node:crypto';

const password = process.argv[2];
if (!password || password.length < 10) {
  console.error('Berikan password (minimal 10 karakter): npm run hash-password -- "password-anda"');
  process.exit(1);
}
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64);
console.log(`scrypt$${salt.toString('hex')}$${hash.toString('hex')}`);
