import assert from 'node:assert/strict';
import test from 'node:test';
import { signToken, verifyToken } from '../src/auth/jwt.js';
import { hashPassword, verifyPassword } from '../src/auth/password.js';
import { usersRepository } from '../src/auth/users.repository.js';

test('JWT válido verifica; adulterado ou expirado é rejeitado', () => {
  const secret = 'segredo-de-teste-com-mais-de-16-chars';
  const token = signToken({ sub: '1', email: 'a@b.c', role: 'auditor' }, secret);
  const payload = verifyToken(token, secret);
  assert.equal(payload?.role, 'auditor');
  assert.equal(verifyToken(token, 'outro-segredo-qualquer-123456'), null);
  const [h, p] = token.split('.');
  const forged = `${h}.${Buffer.from(JSON.stringify({ sub: '1', email: 'a@b.c', role: 'admin', iat: 0, exp: 9999999999 })).toString('base64url')}.assinatura-falsa`;
  assert.equal(verifyToken(forged, secret), null);
  const expired = signToken({ sub: '1', email: 'a@b.c', role: 'viewer' }, secret, -10);
  assert.equal(verifyToken(expired, secret), null);
  assert.ok(p.length > 0);
});

test('senha com scrypt: correta passa, errada não', () => {
  const stored = hashPassword('minha-senha');
  assert.ok(stored.startsWith('scrypt$'));
  assert.equal(verifyPassword('minha-senha', stored), true);
  assert.equal(verifyPassword('outra-senha', stored), false);
});

test('login demo autentica com papel; credencial errada retorna null', async () => {
  const admin = await usersRepository.authenticate('admin@demo.local', 'admin1234');
  assert.equal(admin?.role, 'admin');
  const viewer = await usersRepository.authenticate('viewer@demo.local', 'viewer1234');
  assert.equal(viewer?.role, 'viewer');
  assert.equal(await usersRepository.authenticate('admin@demo.local', 'errada'), null);
  assert.equal(await usersRepository.authenticate('ninguem@demo.local', 'admin1234'), null);
});
