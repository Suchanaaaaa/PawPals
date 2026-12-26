
const request = require('supertest');
const bcrypt = require('bcryptjs');

const app = require('../server');
const User = require('../models/User');
const Pet = require('../models/Pet');
const AdoptionRequest = require('../models/AdoptionRequest');

const API = '/api/adoptions';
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

async function createPet(owner, status = 'Available') {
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

async function createAdoptionRequest(pet, adopter, status = 'Pending') {
  return AdoptionRequest.create({
    pet: pet._id,
    adopter: adopter._id,
    message: 'I want to adopt this pet',
    phone: '01712345678',
    address: 'Sylhet, Bangladesh',
    status
  });
}

describe('Adoption API Tests', () => {

  test('POST /request/:petId should submit an adoption request', async () => {
    const owner = await createUser('user', 'owner@example.com');
    const adopter = await createUser('user', 'adopter@example.com');
    const pet = await createPet(owner);

    const agent = request.agent(app);
    await login(agent, 'adopter@example.com');

    const response = await agent
      .post(`${API}/request/${pet._id}`)
      .set('Origin', ORIGIN)
      .send({
        message: 'I want to adopt Tommy',
        phone: '01712345678',
        address: 'Sylhet'
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.request.status).toBe('Pending');
    expect(response.body.request.adopter).toBe(adopter._id.toString());
  });

  test('POST /request/:petId should reject unavailable pets', async () => {
    const owner = await createUser('user', 'owner@example.com');
    await createUser('user', 'adopter@example.com');
    const pet = await createPet(owner, 'Pending');

    const agent = request.agent(app);
    await login(agent, 'adopter@example.com');

    const response = await agent
      .post(`${API}/request/${pet._id}`)
      .set('Origin', ORIGIN)
      .send({
        message: 'Please accept my request',
        phone: '01712345678',
        address: 'Sylhet'
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      'This pet is not available for adoption'
    );
  });

  test('POST /request/:petId should reject owners adopting their own pets', async () => {
    const owner = await createUser();
    const pet = await createPet(owner);

    const agent = request.agent(app);
    await login(agent);

    const response = await agent
      .post(`${API}/request/${pet._id}`)
      .set('Origin', ORIGIN)
      .send({
        message: 'I want my own pet',
        phone: '01712345678',
        address: 'Sylhet'
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      'You cannot adopt your own pet'
    );
  });

  test('POST /request/:petId should reject duplicate pending requests', async () => {
    const owner = await createUser('user', 'owner@example.com');
    const adopter = await createUser('user', 'adopter@example.com');
    const pet = await createPet(owner);

    await createAdoptionRequest(pet, adopter);

    const agent = request.agent(app);
    await login(agent, 'adopter@example.com');

    const response = await agent
      .post(`${API}/request/${pet._id}`)
      .set('Origin', ORIGIN)
      .send({
        message: 'Another request',
        phone: '01712345678',
        address: 'Sylhet'
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      'You already submitted an adoption request for this pet'
    );
  });

  test('POST /request/:petId should return 404 for missing pets', async () => {
    await createUser();

    const agent = request.agent(app);
    await login(agent);

    const response = await agent
      .post(`${API}/request/507f1f77bcf86cd799439011`)
      .set('Origin', ORIGIN)
      .send({
        message: 'Adoption request',
        phone: '01712345678',
        address: 'Sylhet'
      });

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe('Pet not found');
  });

  test('POST /request/:petId should reject unauthenticated users', async () => {
    const owner = await createUser();
    const pet = await createPet(owner);

    const response = await request(app)
      .post(`${API}/request/${pet._id}`)
      .set('Origin', ORIGIN)
      .send({
        message: 'Adoption request',
        phone: '01712345678',
        address: 'Sylhet'
      });

    expect(response.statusCode).toBe(401);
  });

  test('GET /my-requests should return the logged-in user requests', async () => {
    const owner = await createUser('user', 'owner@example.com');
    const adopter = await createUser('user', 'adopter@example.com');
    const pet = await createPet(owner);

    await createAdoptionRequest(pet, adopter);

    const agent = request.agent(app);
    await login(agent, 'adopter@example.com');

    const response = await agent.get(`${API}/my-requests`);

    expect(response.statusCode).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].pet.name).toBe('Tommy');
  });

  test('GET /my-requests should reject unauthenticated users', async () => {
    const response = await request(app).get(`${API}/my-requests`);

    expect(response.statusCode).toBe(401);
  });

  test('GET /admin/all should return all requests for admin', async () => {
    const owner = await createUser('user', 'owner@example.com');
    const adopter = await createUser('user', 'adopter@example.com');
    await createUser('admin', 'admin@example.com');

    const pet = await createPet(owner);
    await createAdoptionRequest(pet, adopter);

    const agent = request.agent(app);
    await login(agent, 'admin@example.com');

    const response = await agent.get(`${API}/admin/all`);

    expect(response.statusCode).toBe(200);
    expect(response.body).toHaveLength(1);
  });

  test('GET /admin/all should reject regular users', async () => {
    await createUser();

    const agent = request.agent(app);
    await login(agent);

    const response = await agent.get(`${API}/admin/all`);

    expect(response.statusCode).toBe(403);
  });

  test('GET /admin/all should reject unauthenticated users', async () => {
    const response = await request(app).get(`${API}/admin/all`);

    expect(response.statusCode).toBe(401);
  });

  test('PUT /admin/approve/:id should approve request and adopt pet', async () => {
    const owner = await createUser('user', 'owner@example.com');
    const adopter = await createUser('user', 'adopter@example.com');
    const otherAdopter = await createUser('user', 'other@example.com');
    await createUser('admin', 'admin@example.com');

    const pet = await createPet(owner);

    const adoption = await createAdoptionRequest(pet, adopter);
    const otherRequest = await createAdoptionRequest(pet, otherAdopter);

    const agent = request.agent(app);
    await login(agent, 'admin@example.com');

    const response = await agent
      .put(`${API}/admin/approve/${adoption._id}`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(200);
    expect(response.body.request.status).toBe('Approved');
    expect(response.body.pet.status).toBe('Adopted');

    const updatedOtherRequest = await AdoptionRequest.findById(otherRequest._id);
    expect(updatedOtherRequest.status).toBe('Rejected');

    const updatedPet = await Pet.findById(pet._id);
    expect(updatedPet.status).toBe('Adopted');
  });

  test('PUT /admin/approve/:id should reject already processed requests', async () => {
    const owner = await createUser('user', 'owner@example.com');
    const adopter = await createUser('user', 'adopter@example.com');
    await createUser('admin', 'admin@example.com');

    const pet = await createPet(owner);
    const adoption = await createAdoptionRequest(pet, adopter, 'Rejected');

    const agent = request.agent(app);
    await login(agent, 'admin@example.com');

    const response = await agent
      .put(`${API}/admin/approve/${adoption._id}`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      'This request has already been processed'
    );
  });

  test('PUT /admin/approve/:id should reject requests when pet is unavailable', async () => {
    const owner = await createUser('user', 'owner@example.com');
    const adopter = await createUser('user', 'adopter@example.com');
    await createUser('admin', 'admin@example.com');

    const pet = await createPet(owner, 'Adopted');
    const adoption = await createAdoptionRequest(pet, adopter);

    const agent = request.agent(app);
    await login(agent, 'admin@example.com');

    const response = await agent
      .put(`${API}/admin/approve/${adoption._id}`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      'This pet is no longer available'
    );
  });

  test('PUT /admin/approve/:id should return 404 for missing request', async () => {
    await createUser('admin');

    const agent = request.agent(app);
    await login(agent);

    const response = await agent
      .put(`${API}/admin/approve/507f1f77bcf86cd799439011`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe('Adoption request not found');
  });

  test('PUT /admin/approve/:id should return 404 when pet does not exist', async () => {
    const adopter = await createUser('user', 'adopter@example.com');
    await createUser('admin', 'admin@example.com');

    const adoption = await AdoptionRequest.create({
      pet: '507f1f77bcf86cd799439011',
      adopter: adopter._id,
      message: 'I want to adopt this pet',
      phone: '01712345678',
      address: 'Sylhet'
    });

    const agent = request.agent(app);
    await login(agent, 'admin@example.com');

    const response = await agent
      .put(`${API}/admin/approve/${adoption._id}`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe('Pet not found');
  });

  test('PUT /admin/approve/:id should reject unauthenticated users', async () => {
    const response = await request(app)
      .put(`${API}/admin/approve/507f1f77bcf86cd799439011`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(401);
  });

  test('PUT /admin/approve/:id should reject regular users', async () => {
    await createUser('user', 'user@example.com');

    const agent = request.agent(app);
    await login(agent, 'user@example.com');

    const response = await agent
      .put(`${API}/admin/approve/507f1f77bcf86cd799439011`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(403);
  });

  test('PUT /admin/reject/:id should reject a pending request', async () => {
    const owner = await createUser('user', 'owner@example.com');
    const adopter = await createUser('user', 'adopter@example.com');
    await createUser('admin', 'admin@example.com');

    const pet = await createPet(owner);
    const adoption = await createAdoptionRequest(pet, adopter);

    const agent = request.agent(app);
    await login(agent, 'admin@example.com');

    const response = await agent
      .put(`${API}/admin/reject/${adoption._id}`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(200);
    expect(response.body.request.status).toBe('Rejected');
  });

  test('PUT /admin/reject/:id should reject already processed requests', async () => {
    const owner = await createUser('user', 'owner@example.com');
    const adopter = await createUser('user', 'adopter@example.com');
    await createUser('admin', 'admin@example.com');

    const pet = await createPet(owner);
    const adoption = await createAdoptionRequest(pet, adopter, 'Approved');

    const agent = request.agent(app);
    await login(agent, 'admin@example.com');

    const response = await agent
      .put(`${API}/admin/reject/${adoption._id}`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      'This request has already been processed'
    );
  });

  test('PUT /admin/reject/:id should return 404 for missing request', async () => {
    await createUser('admin');

    const agent = request.agent(app);
    await login(agent);

    const response = await agent
      .put(`${API}/admin/reject/507f1f77bcf86cd799439011`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe('Adoption request not found');
  });

  test('PUT /admin/reject/:id should reject unauthenticated users', async () => {
    const response = await request(app)
      .put(`${API}/admin/reject/507f1f77bcf86cd799439011`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(401);
  });

  test('PUT /admin/reject/:id should reject regular users', async () => {
    await createUser('user', 'user@example.com');

    const agent = request.agent(app);
    await login(agent, 'user@example.com');

    const response = await agent
      .put(`${API}/admin/reject/507f1f77bcf86cd799439011`)
      .set('Origin', ORIGIN);

    expect(response.statusCode).toBe(403);
  });

});

describe('Status Enum Validation Tests', () => {

  test('Pet should reject invalid status values', async () => {
    const owner = await createUser();

    const pet = new Pet({
      name: 'Tommy',
      category: 'Dog',
      age: 2,
      gender: 'Male',
      location: 'Sylhet',
      description: 'Friendly pet',
      owner: owner._id,
      status: 'InvalidStatus'
    });

    await expect(pet.validate()).rejects.toHaveProperty('errors.status');
  });

  test('AdoptionRequest should reject invalid status values', async () => {
    const owner = await createUser('user', 'owner@example.com');
    const adopter = await createUser('user', 'adopter@example.com');
    const pet = await createPet(owner);

    const adoption = new AdoptionRequest({
      pet: pet._id,
      adopter: adopter._id,
      message: 'I want to adopt this pet',
      phone: '01712345678',
      address: 'Sylhet',
      status: 'InvalidStatus'
    });

    await expect(adoption.validate()).rejects.toHaveProperty('errors.status');
  });

  test('AdoptionRequest should use Pending as the default status', async () => {
    const owner = await createUser('user', 'owner@example.com');
    const adopter = await createUser('user', 'adopter@example.com');
    const pet = await createPet(owner);

    const adoption = new AdoptionRequest({
      pet: pet._id,
      adopter: adopter._id,
      message: 'I want to adopt this pet',
      phone: '01712345678',
      address: 'Sylhet'
    });

    expect(adoption.status).toBe('Pending');
  });

});
