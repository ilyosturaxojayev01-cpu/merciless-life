import './tz.js';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import auth from './routes/auth.js';
import interviews from './routes/interviews.js';
import avatars from './routes/avatars.js';
import { TZ, fmtDateTime } from './tz.js';

const app = express();
app.use(helmet());
const allowedOrigins = [
  'http://localhost:5173',
  process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json({ limit: '2mb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 80 }), auth);
app.use('/api', interviews);
app.use('/api', avatars);
app.get('/api/time', (_, res) => res.json({ now: new Date().toISOString(), tz: TZ, offset: '+05:00' }));

app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: "Rasm hajmi juda katta (3 MB dan oshmasin)" });
  console.error(err);
  res.status(err.status || 500).json({ error: 'Server xatosi' });
});

await mongoose.connect(process.env.MONGO_URI);
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server: http://localhost:${port}  |  ${fmtDateTime()} (UTC+5)`));
