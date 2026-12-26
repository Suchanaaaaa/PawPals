
const request = require('supertest');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const app = require('../server');
const User = require('../models/User');
const Session = require('../models/Session');

const API = '/api/auth';
const ORIGIN = 'http://localhost:3000';

async function createTestUser() {
  const password = await bcrypt.hash('Password123', 10);

  return User.create({
    name: 'Test User',
    email: 'test@example.com',
    password,
    role: 'user'
  });
}

describe('Authentication API Tests', () => {

  test('POST /register should create a new user', async () => {
    const response = await request(app)
      .post(`${API}/register`)
      .set('Origin', ORIGIN)
      .send({
        name: 'New User',
        email: 'new@example.com',
        password: 'Password123'
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.message).toBe('Registration successful');
    expect(response.body.user.email).toBe('new@example.com');
  });

  test('POST /register should reject duplicate email', async () => {
    await createTestUser();

    const response = await request(app)
      .post(`${API}/register`)
      .set('Origin', ORIGIN)
      .send({
        name: 'Another User',
        email: 'test@example.com',
        password: 'Password123'
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe('User already exists');
  });

  test('POST /register should reject missing fields', async () => {
    const response = await request(app)
      .post(`${API}/register`)
      .set('Origin', ORIGIN)
      .send({
        name: 'New User'
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      'Name, email and password are required'
    );
  });

  test('POST /login should login and set authentication cookies', async () => {
    await createTestUser();

    const response = await request(app)
      .post(`${API}/login`)
      .set('Origin', ORIGIN)
      .send({
        email: 'test@example.com',
        password: 'Password123'
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe('Login successful');

    const cookies = response.headers['set-cookie'];

    expect(cookies.some(cookie => cookie.startsWith('accessToken='))).toBe(true);
    expect(cookies.some(cookie => cookie.startsWith('refreshToken='))).toBe(true);

    expect(await Session.countDocuments()).toBe(1);
  });

  test('POST /login should reject incorrect password', async () => {
    await createTestUser();

    const response = await request(app)
      .post(`${API}/login`)
      .set('Origin', ORIGIN)
      .send({
        email: 'test@example.com',
        password: 'WrongPassword'
      });

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe('Invalid email or password');
  });

  test('GET /me should return the authenticated user', async () => {
    await createTestUser();

    const agent = request.agent(app);

    await agent
      .post(`${API}/login`)
      .set('Origin', ORIGIN)
      .send({
        email: 'test@example.com',
        password: 'Password123'
      });

    const response = await agent.get(`${API}/me`);

    expect(response.statusCode).toBe(200);
    expect(response.body.user.email).toBe('test@example.com');
    expect(response.body.user).not.toHaveProperty('password');
  });

  test('GET /me should reject requests without authentication', async () => {
    const response = await request(app).get(`${API}/me`);

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe('Authentication required');
  });

  test('POST /refresh should rotate the refresh token', async () => {
    await createTestUser();

    const agent = request.agent(app);

    const loginResponse = await agent
      .post(`${API}/login`)
      .set('Origin', ORIGIN)
      .send({
        email: 'test@example.com',
        password: 'Password123'
      });

    const oldRefreshCookie = loginResponse.headers['set-cookie']
      .find(cookie => cookie.startsWith('refreshToken='))
      .split(';')[0];

    const refreshResponse = await agent
      .post(`${API}/refresh`)
      .set('Origin', ORIGIN);

    expect(refreshResponse.statusCode).toBe(200);
    expect(refreshResponse.body.message).toBe('Session refreshed');

    const newRefreshCookie = refreshResponse.headers['set-cookie']
      .find(cookie => cookie.startsWith('refreshToken='))
      .split(';')[0];

    expect(newRefreshCookie).not.toBe(oldRefreshCookie);
    expect(await Session.countDocuments()).toBe(2);

    const oldToken = oldRefreshCookie.split('=')[1];
    const oldHash = crypto
      .createHash('sha256')
      .update(oldToken)
      .digest('hex');

    const oldSession = await Session.findOne({
      refreshTokenHash: oldHash
    });

    expect(oldSession.revokedAt).not.toBeNull();
  });

  test('POST /logout should revoke the session and clear cookies', async () => {
    await createTestUser();

    const agent = request.agent(app);

    await agent
      .post(`${API}/login`)
      .set('Origin', ORIGIN)
      .send({
        email: 'test@example.com',
        password: 'Password123'
      });

    const logoutResponse = await agent
      .post(`${API}/logout`)
      .set('Origin', ORIGIN);

    expect(logoutResponse.statusCode).toBe(200);
    expect(logoutResponse.body.message).toBe('Logout successful');

    const response = await agent.get(`${API}/me`);

    expect(response.statusCode).toBe(401);

    const session = await Session.findOne();

    expect(session.revokedAt).not.toBeNull();
  });

});
