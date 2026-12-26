
const dns = require('dns');

// MongoDB Atlas DNS
dns.setServers(['8.8.8.8', '8.8.4.4']);

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');

require('dotenv').config();

const app = express();

// ==========================================
// App Configuration
// ==========================================

app.set('trust proxy', 1);

// ==========================================
// CORS Configuration
// ==========================================

const allowedOrigins = [
  'https://paw-pals-three.vercel.app',
  'http://localhost:3000'
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests without Origin (e.g. server-to-server)
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
}));

// ==========================================
// General Middleware
// ==========================================

app.use(express.json());
app.use(cookieParser());

// ==========================================
// CSRF Protection
// ==========================================

app.use((req, res, next) => {
  const protectedMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];

  if (!protectedMethods.includes(req.method)) {
    return next();
  }

  const origin = req.get('Origin');

  if (!origin || !allowedOrigins.includes(origin)) {
    return res.status(403).json({
      message: 'Invalid request origin'
    });
  }

  next();
});

// ==========================================
// MongoDB Connection (Vercel Compatible)
// ==========================================

let cachedConnection = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (cachedConnection) {
    return cachedConnection;
  }

  const MONGO_URI = process.env.MONGO_URI;

  if (!MONGO_URI) {
    throw new Error('MONGO_URI is not defined');
  }

  cachedConnection = mongoose.connect(MONGO_URI);

  try {
    await cachedConnection;
    console.log('MongoDB Atlas Connected successfully!');
  } catch (error) {
    cachedConnection = null;
    console.error('MongoDB connection error:', error.message);
    throw error;
  }
}

// Connect to MongoDB before processing API requests
app.use(async (req, res, next) => {

  // Skip Atlas connection during automated testing.
  // Tests will use MongoDB Memory Server.
  if (process.env.NODE_ENV === 'test') {
    return next();
  }

  try {
    await connectDB();
    next();
  } catch (error) {
    return res.status(503).json({
      message: 'Database connection failed',
      error: process.env.NODE_ENV === 'production'
        ? 'Please try again later'
        : error.message
    });
  }
});


// ==========================================
// Routes Import
// ==========================================

const authRoutes = require('./routes/authRoutes');
const petRoutes = require('./routes/petRoutes');
const adoptionRoutes = require('./routes/adoptionRoutes');

// ==========================================
// API Routes
// ==========================================

app.use('/api/auth', authRoutes);
app.use('/api/pets', petRoutes);
app.use('/api/adoptions', adoptionRoutes);

// ==========================================
// Test Route
// ==========================================

app.get('/', (req, res) => {
  res.json({
    message: 'PawPals Backend API is running successfully!'
  });
});

// ==========================================
// 404 Handler
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    message: 'API route not found'
  });
});

// ==========================================
// Error Handler
// ==========================================

app.use((err, req, res, next) => {
  console.error('Server error:', err.message);

  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({
      message: 'CORS policy: Origin not allowed'
    });
  }

  res.status(500).json({
    message: 'Internal server error'
  });
});

// ==========================================
// Vercel Export
// ==========================================

module.exports = app;

// ==========================================
// Local Development Server
// ==========================================

if (
  process.env.NODE_ENV !== 'production' &&
  process.env.NODE_ENV !== 'test'
) {
  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}
