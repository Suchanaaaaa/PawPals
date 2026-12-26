const dns = require('dns');

// MongoDB Atlas DNS issue হলে Google DNS ব্যবহার করবে
dns.setServers(['8.8.8.8', '8.8.4.4']);

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');

require('dotenv').config();

// ==========================================
// App Initialize
// ==========================================
const app = express();

// Vercel proxy support
app.set('trust proxy', 1);

// ==========================================
// Middleware
// ==========================================
const normalizeOrigin = (url) => url.trim().replace(/\/+$/, '');

const allowedOrigins = [
  'https://paw-pals-three.vercel.app',
  'https://paw-pals-frontend.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173',
  process.env.CLIENT_URL,
]
  .filter(Boolean)
  .map(normalizeOrigin);

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(normalizeOrigin(origin))) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json());
app.use(cookieParser());

// CSRF Protection: Validate request origin
app.use((req, res, next) => {
  const protectedMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];

  if (!protectedMethods.includes(req.method)) {
    return next();
  }

  const origin = req.get('Origin');

  if (!origin || !allowedOrigins.includes(normalizeOrigin(origin))) {
    return res.status(403).json({
      message: 'Invalid request origin'
    });
  }

  next();
});

// ==========================================
// Routes Import
// ==========================================
const authRoutes = require('./routes/authRoutes');
const petRoutes = require('./routes/petRoutes');
const adoptionRoutes = require('./routes/adoptionRoutes');

// ==========================================
// Routes
// ==========================================
app.use('/api/auth', authRoutes);
app.use('/api/pets', petRoutes);
app.use('/api/adoptions', adoptionRoutes);

// ==========================================
// MongoDB Atlas Connection
// ==========================================
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('MONGO_URI is not defined in environment variables');
} else {
  mongoose
    .connect(MONGO_URI)
    .then(() => {
      console.log('MongoDB Atlas Connected successfully!');
    })
    .catch((err) => {
      console.error('MongoDB connection error:', err);
    });
}

// ==========================================
// Test Route
// ==========================================
app.get('/', (req, res) => {
  res.json({
    message: 'PawPals Backend API is running successfully!'
  });
});

// ==========================================
// Vercel Export
// ==========================================
module.exports = app;

// ==========================================
// Local Development Server
// ==========================================
if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}