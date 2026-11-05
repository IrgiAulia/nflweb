#!/usr/bin/env node
// Pemakaian: npm run generate-token
// Mencetak token acak 32 karakter untuk PANITIA_TOKEN (dan, bila perlu, AUTH_SECRET).
import { randomBytes } from 'node:crypto';

console.log(randomBytes(24).toString('base64url'));
