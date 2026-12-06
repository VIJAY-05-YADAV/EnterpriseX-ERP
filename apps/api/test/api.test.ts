import request from 'supertest';
import { app } from '../src/index';
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('health endpoint responds', async () => {
  const response = await request(app).get('/health');
  assert.ok([200, 503].includes(response.status));
});

test('dashboard rejects unauthenticated access', async () => {
  const response = await request(app).get('/api/dashboard');
  assert.equal(response.status, 401);
});

test('registration rejects invalid payload', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ email: 'bad', password: '123' });
  assert.equal(response.status, 400);
});
