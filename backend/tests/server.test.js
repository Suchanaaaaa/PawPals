const request = require('supertest');
const app = require('../server');

describe('PawPals Backend API', () => {

  test('GET / should return API running message', async () => {
    const response = await request(app).get('/');

    expect(response.statusCode).toBe(200);

    expect(response.body).toEqual({
      message: 'PawPals Backend API is running successfully!'
    });
  });

});