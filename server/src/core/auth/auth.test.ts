import { describe, expect, it } from 'vitest';
import { AppError } from '../errors.js';
import { hashPassword, verifyPassword } from './password.js';
import { signAuthToken, verifyAuthToken } from './token.js';

const SECRET = 'test-secret-yang-panjangnya-lebih-dari-32-karakter';

describe('NFR-03 keamanan kata sandi dan sesi', () => {
  it('menyimpan kata sandi sebagai hash bcryptjs yang dapat diverifikasi', async () => {
    const hash = await hashPassword('Rahasia123!');
    expect(hash).not.toBe('Rahasia123!');
    await expect(verifyPassword('Rahasia123!', hash)).resolves.toBe(true);
    await expect(verifyPassword('Salah123!', hash)).resolves.toBe(false);
  });

  it('menandatangani token dengan masa berlaku 12 jam', () => {
    const token = signAuthToken(42, SECRET);
    expect(verifyAuthToken(token, SECRET)).toBe(42);
    const payload = JSON.parse(
      Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8'),
    ) as { iat: number; exp: number; sub: string };
    expect(payload.sub).toBe('42');
    expect(payload.exp - payload.iat).toBe(12 * 60 * 60);
  });

  it('menolak token yang rusak atau ditandatangani dengan rahasia lain', () => {
    expect(() => verifyAuthToken('token-rusak', SECRET)).toThrow(AppError);
    const token = signAuthToken(1, 'rahasia-lain-yang-panjangnya-lebih-dari-32');
    expect(() => verifyAuthToken(token, SECRET)).toThrow(AppError);
  });
});

describe('FR-USR-01 validasi masukan login', () => {
  it('menolak token tanpa subjek sebagai sesi tidak sah', () => {
    expect(() => verifyAuthToken('', SECRET)).toThrow(AppError);
  });
});
