import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { User } from '../src/models.js';

let db;
before(async () => {
  process.env.JWT_SECRET = 'test-secret';
  db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri());
  await User.init(); // build the unique email index
});
after(async () => {
  await mongoose.disconnect();
  await db.stop();
});

const register = async (email) => {
  const res = await request(app).post('/api/auth/register')
    .send({ name: 'Test', email, password: 'password123' }).expect(201);
  return { Authorization: `Bearer ${res.body.token}` };
};

test('task lifecycle and ownership', async () => {
  const alice = await register('alice@example.com');
  const bob = await register('bob@example.com');
  await request(app).get('/api/tasks').expect(401);

  const { body: task } = await request(app).post('/api/tasks').set(alice)
    .send({ title: 'Write report' }).expect(201);
  assert.equal(task.status, 'Pending');

  await request(app).patch(`/api/tasks/${task._id}`).set(bob).send({ title: 'x' }).expect(404);
  await request(app).delete(`/api/tasks/${task._id}`).set(bob).expect(404);

  await request(app).patch(`/api/tasks/${task._id}`).set(alice).send({ status: 'Completed' }).expect(200);
  const found = await request(app).get('/api/tasks?q=report&status=Completed').set(alice).expect(200);
  assert.equal(found.body.length, 1);

  await request(app).delete(`/api/tasks/${task._id}`).set(alice).expect(204);
});

test('duplicate email is rejected', async () => {
  await register('sam@example.com');
  await request(app).post('/api/auth/register')
    .send({ name: 'Sam', email: 'SAM@example.com', password: 'password123' }).expect(409);
});
