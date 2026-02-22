require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { initDB } = require('./config/db');

const app = express();

// Connect Turso DB
initDB();

app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || '*',
  credentials: true
}));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
const aiLimiter = rateLimit({ windowMs: 60 * 1000, max: 20 });
app.use('/api/', limiter);
app.use('/api/coach', aiLimiter);
app.use('/api/feedback', aiLimiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth',      require('./routes/auth'));
app.use('/api/coach',     require('./routes/coach'));
app.use('/api/feedback',  require('./routes/feedback'));
app.use('/api/planner',   require('./routes/planner'));
app.use('/api/skill-gap', require('./routes/skillGap'));
app.use('/api/integrity', require('./routes/integrity'));
app.use('/api/progress',  require('./routes/progress'));

app.get('/health', (req, res) => {
  res.json({ status: 'EduMind API is running 🚀', timestamp: new Date() });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🟢 EduMind backend running on http://localhost:${PORT}`);
  console.log(`   ENV: ${process.env.NODE_ENV}`);
});
