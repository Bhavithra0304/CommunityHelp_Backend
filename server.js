require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes     = require('./src/routes/auth');
const requestRoutes  = require('./src/routes/requests');
const offerRoutes    = require('./src/routes/offers');
const userRoutes     = require('./src/routes/users');
const errorHandler   = require('./src/middleware/errorHandler');

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Community Help Platform API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth',     authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/offers',   offerRoutes);
app.use('/api/users',    userRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found.` });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`\n🚀  Community Help Platform API`);
  console.log(`   Running on: http://localhost:${PORT}`);
  console.log(`   Health:     http://localhost:${PORT}/api/health`);
  console.log(`   Frontend:   ${process.env.CLIENT_URL || 'http://localhost:3000'}\n`);
});

module.exports = app;
