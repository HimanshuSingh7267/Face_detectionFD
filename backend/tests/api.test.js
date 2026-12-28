import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import {
  decryptBiometricVector,
  encryptBiometricVector,
} from '../src/services/encryption.service.js';
import { cosineSimilarity } from '../src/services/duplicateDetection.service.js';
import {
  _clearChallengeStoreForTest,
  consumeVerificationChallenge,
  createVerificationChallenge,
} from '../src/services/faceChallenge.service.js';

describe('FaceVision Backend Regression Suite', () => {
  it('GET /api/v1/health returns 200 with security and rate-limit headers', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.ok(res.headers['ratelimit-limit']);
  });

  it('rejects unauthenticated requests to protected endpoints with 401', async () => {
    const protectedEndpoints = [
      ['get', '/api/v1/users/me'],
      ['get', '/api/v1/detections'],
      ['get', '/api/v1/analytics/summary'],
      ['get', '/api/v1/face-registration/status'],
      ['get', '/api/v1/face-auth/status'],
    ];

    for (const [method, path] of protectedEndpoints) {
      const res = await request(app)[method](path);
      assert.equal(res.status, 401, `Expected 401 for ${method.toUpperCase()} ${path}`);
    }
  });

  it('enforces single-use and user-bound verification challenges', () => {
    _clearChallengeStoreForTest();
    const ch = createVerificationChallenge({ userId: 'user-1', purpose: 'verify' });
    assert.ok(ch.challengeId);
    assert.equal(ch.expiresIn, 60);

    // Wrong user cannot consume challenge
    assert.throws(
      () =>
        consumeVerificationChallenge({
          challengeId: ch.challengeId,
          userId: 'user-2',
          purpose: 'verify',
        }),
      /does not belong/
    );

    // Valid user consumes once
    const consumed = consumeVerificationChallenge({
      challengeId: ch.challengeId,
      userId: 'user-1',
      purpose: 'verify',
    });
    assert.equal(consumed.challengeId, ch.challengeId);

    // Replay rejected
    assert.throws(
      () =>
        consumeVerificationChallenge({
          challengeId: ch.challengeId,
          userId: 'user-1',
          purpose: 'verify',
        }),
      /Invalid or expired/
    );
  });

  it('encrypts and decrypts 512-D biometric embeddings with AES-256-GCM key versioning', () => {
    const vec = Array.from({ length: 512 }, (_, i) => Math.sin(i) * 0.03);
    const enc = encryptBiometricVector(vec);
    assert.ok(enc.iv);
    assert.ok(enc.authTag);
    assert.ok(enc.ciphertext);
    assert.equal(enc.keyVersion, 'v1');

    const dec = decryptBiometricVector(enc);
    assert.equal(dec.length, 512);
    const maxDiff = Math.max(...vec.map((v, i) => Math.abs(v - dec[i])));
    assert.ok(maxDiff < 1e-6);
  });

  it('computes accurate cosine similarity for unit vectors', () => {
    assert.ok(Math.abs(cosineSimilarity([1, 0, 0], [1, 0, 0]) - 1) < 1e-6);
    assert.ok(Math.abs(cosineSimilarity([1, 0, 0], [0, 1, 0])) < 1e-6);
  });
});
