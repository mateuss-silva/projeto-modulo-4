import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifySignature } from './signature';

const secret = 's3cret';
const body = Buffer.from('{"a":1}');
const sign = (b: Buffer, s = secret) =>
  'sha256=' + createHmac('sha256', s).update(b).digest('hex');

describe('verifySignature', () => {
  it('accepts a valid signature', () => {
    expect(verifySignature(secret, body, sign(body))).toBe(true);
  });
  it('rejects a signature made with another secret', () => {
    expect(verifySignature(secret, body, sign(body, 'other'))).toBe(false);
  });
  it('rejects a missing header', () => {
    expect(verifySignature(secret, body, undefined)).toBe(false);
  });
  it('rejects a malformed header of different length', () => {
    expect(verifySignature(secret, body, 'sha256=abc')).toBe(false);
  });
  it('rejects when secret is not configured', () => {
    expect(verifySignature('', body, sign(body))).toBe(false);
  });
});
