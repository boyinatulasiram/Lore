import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../src/utils/crypto.js';
import {
  createAdminSessionToken,
  verifyAdminSessionToken,
} from '../src/middleware/adminAuth.js';

describe('Admin Password Hashing & Session Tokens', () => {
  it('hashes and verifies passwords with per-user salt', () => {
    const hash1 = hashPassword('super-secret-pass');
    const hash2 = hashPassword('super-secret-pass');
    expect(hash1).not.toBe(hash2);
    expect(verifyPassword('super-secret-pass', hash1)).toBe(true);
    expect(verifyPassword('wrong-pass', hash1)).toBe(false);
  });

  it('creates and verifies signed admin session tokens', () => {
    const token = createAdminSessionToken('admin-uuid-1', 'admin');
    const verified = verifyAdminSessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.sub).toBe('admin-uuid-1');
    expect(verified?.username).toBe('admin');
  });

  it('rejects tampered session tokens', () => {
    const token = createAdminSessionToken('admin-uuid-1', 'admin');
    const tampered = `${token.slice(0, -4)}XXXX`;
    expect(verifyAdminSessionToken(tampered)).toBeNull();
  });
});
