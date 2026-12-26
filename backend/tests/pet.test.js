const request = require('supertest');
const bcrypt = require('bcryptjs');

const app = require('../server');
const User = require('../models/User');
const Pet = require('../models/Pet');

const API = '/api/pets';
const ORIGIN = 'http://localhost:3000';

async function createUser(role = 'user', email = 'test@example.com') {
  const password = await bcrypt.hash('Password123', 10);

  return User.create({
    name: 'Test User',
    email,
    password,
    role
  });
}

async function login(agent, email = 'test@example.com') {
  return agent
    .post('/api/auth/login')
    .set('Origin', ORIGIN)
    .send({
      email,
      password: 'Password123'
    });
}

async function createPet(owner, status = 'Pending') {
  return Pet.create({
    name: 'Tommy',
    category: 'Dog',
    age: 2,
    gender: 'Male',
    location: 'Sylhet',
    description: 'Friendly pet',
    image: '',
    owner: owner._id,
    status
  });
}

describe('Pet API Tests', () => {

  test('GET / should return only available pets', async () => {
    const owner = await createUser();

    await createPet(owner, 'Available');
    await createPet(owner, 'Pending');

    const response = await request(app).get(`${API}/`);

    expect(response.statusCode).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].status).toBe('Available');
  });

  test('POST /add should create a pending pet', async () => {
    await createUser();

    const agent = request.agent(app);
    await login(agent);

    const response = await agent
      .post(`${API}/add`)
      .set('Origin', ORIGIN)
      .send({
        name: 'Buddy',
        category: 'Dog',
        age: 1,
        gender: 'Male',
        location: 'Sylhet',
        description: 'Friendly dog',
        image: ''
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.pet.status).toBe('Pending');
    expect(response.body.pet.name).toBe('Buddy');
  });

  test('POST /add should reject unauthenticated users', async () => {
    const response = await request(app)
      .post(`${API}/add`)
      .set('Origin', ORIGIN)
      .send({
        name: 'Buddy',
        category: 'Dog',
        age: 1,
        gender: 'Male',
        location: 'Sylhet',
        description: 'Friendly dog'
      });

    expect(response.statusCode).toBe(401);
  });

  test('GET /admin/pending should return pending pets for admin', async () => {
    const admin = await createUser('admin');

    await createPet(admin, 'Pending');
    await createPet(admin, 'Available');

    const agent = request.agent(app);
    await login(agent);

    const response = await agent.get(`${API}/admin/pending`);

    expect(response.statusCode).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].status).toBe('Pending');
  });

  test('GET /admin/pending should reject regular users', async () => {
    await createUser('user');

    const agent = request.agent(app);
    await login(agent);

    const response = await agent.get(`${API}/admin/pending`);

    expect(response.statusCode).toBe(403);
    expect(response.body.message).toBe('Admin access required');
  });

  test('PUT /admin/approve/:id should approve a pet', async () => {
    const admin = await createUser('admin');
    const pet = await createPet(admin);

    const agent = request.agent(app);
    await login(agent);

    const response = await agent
      .put(`${API}/admin/approve/${pet._id}`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(200);
    expect(response.body.pet.status).toBe('Available');
  });

  test('PUT /admin/reject/:id should reject a pet', async () => {
    const admin = await createUser('admin');
    const pet = await createPet(admin);

    const agent = request.agent(app);
    await login(agent);

    const response = await agent
      .put(`${API}/admin/reject/${pet._id}`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(200);
    expect(response.body.pet.status).toBe('Rejected');
  });

  test('GET /:id should return pet details', async () => {
    const owner = await createUser();
    const pet = await createPet(owner, 'Available');

    const response = await request(app).get(`${API}/${pet._id}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.name).toBe('Tommy');
  });

  test('GET /:id should return 404 for missing pet', async () => {
    const owner = await createUser();
    const pet = await createPet(owner);

    await Pet.deleteOne({ _id: pet._id });

    const response = await request(app).get(`${API}/${pet._id}`);

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe('Pet not found');
  });

  test('DELETE /:id should allow the owner to delete a pet', async () => {
    const owner = await createUser();
    const pet = await createPet(owner);

    const agent = request.agent(app);
    await login(agent);

    const response = await agent
      .delete(`${API}/${pet._id}`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe('Pet removed successfully');

    expect(await Pet.findById(pet._id)).toBeNull();
  });

  test('DELETE /:id should reject a different user', async () => {
    const owner = await createUser('user', 'owner@example.com');
    const pet = await createPet(owner);

    await createUser('user', 'another@example.com');

    const agent = request.agent(app);
    await login(agent, 'another@example.com');

    const response = await agent
      .delete(`${API}/${pet._id}`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe('Unauthorized action');
  });

});
