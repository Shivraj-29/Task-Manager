import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { User, Task, STATUSES } from './models.js';

export const app = express();
app.use(express.json({ limit: '20kb' }));

const session = (user) => ({
  token: jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' }),
  name: user.name,
});
const fail = (res, code, error) => res.status(code).json({ error });

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body ?? {};
  if (![name, email, password].every((v) => typeof v === 'string' && v.trim()))
    return fail(res, 400, 'Enter your name, email and password.');
  if (password.length < 8) return fail(res, 400, 'Use at least 8 characters for the password.');
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash });
  res.status(201).json(session(user));
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string')
    return fail(res, 400, 'Enter your email and password.');
  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return fail(res, 401, 'Email or password is incorrect.');
  res.json(session(user));
});

function auth(req, res, next) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    req.userId = jwt.verify(token, process.env.JWT_SECRET).id;
    next();
  } catch {
    fail(res, 401, 'Please log in again.');
  }
}

const tasks = express.Router();
tasks.use(auth);

// Only these fields can be set by the client, so "owner" can't be overwritten.
const fields = (body = {}) =>
  Object.fromEntries(['title', 'description', 'status']
    .filter((k) => typeof body[k] === 'string')
    .map((k) => [k, body[k]]));

// True when a title is sent but is empty or only spaces.
const blankTitle = (body) => typeof body?.title === 'string' && !body.title.trim();

tasks.get('/', async (req, res) => {
  const filter = { owner: req.userId };
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    const text = req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = new RegExp(text, 'i');
    filter.$or = [{ title: match }, { description: match }];
  }
  res.json(await Task.find(filter).sort({ createdAt: -1 }));
});

tasks.post('/', async (req, res) => {
  if (typeof req.body?.title !== 'string' || !req.body.title.trim())
    return fail(res, 400, 'Enter a task title.');
  res.status(201).json(await Task.create({ ...fields(req.body), owner: req.userId }));
});

tasks.patch('/:id', async (req, res) => {
  if (blankTitle(req.body)) return fail(res, 400, 'Enter a task title.');
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, owner: req.userId },
    fields(req.body),
    { new: true, runValidators: true },
  );
  if (!task) return fail(res, 404, 'Task not found.');
  res.json(task);
});

tasks.delete('/:id', async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.userId });
  if (!task) return fail(res, 404, 'Task not found.');
  res.status(204).end();
});

app.use('/api/tasks', tasks);

// In production, Express also serves the built React app.
app.use(express.static(fileURLToPath(new URL('../../client/dist', import.meta.url))));

app.use((err, req, res, next) => {
  if (err.code === 11000) return fail(res, 409, 'That email is already registered. Log in instead.');
  if (err instanceof mongoose.Error.ValidationError) return fail(res, 400, err.message);
  if (err instanceof mongoose.Error.CastError) return fail(res, 404, 'Task not found.');
  if (err.status < 500) return fail(res, err.status, 'Invalid request.');
  console.error(err);
  fail(res, 500, 'Something went wrong on the server. Try again.');
});