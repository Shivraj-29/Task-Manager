import 'dotenv/config';
import mongoose from 'mongoose';
import { app } from './app.js';

const { MONGODB_URI, JWT_SECRET, PORT = 5000 } = process.env;
if (!MONGODB_URI || !JWT_SECRET) throw new Error('Set MONGODB_URI and JWT_SECRET (see .env.example).');

await mongoose.connect(MONGODB_URI);
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
