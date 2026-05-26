require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('../config/db');

const app = express();
connectDB();

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/accounts', require('./routes/accountRoutes'));
app.use('/api/loans', require('./routes/loanRoutes'));

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🏦 Banking System API is running!',
    endpoints: {
      auth: '/api/auth',
      accounts: '/api/accounts',
      loans: '/api/loans',
    },
  });
});

app.use((req, res) => res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found.` }));
app.use((err, req, res, next) => res.status(500).json({ success: false, message: err.message }));

const PORT = process.env.PORT || 5004;
app.listen(PORT, () => console.log(`🚀 Banking API running on http://localhost:${PORT}`));
