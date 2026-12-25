
const express = require('express');
const cors = require('cors');
const path = require('path');

const setupRoutes = require('./routes/setup');
const verifyRoutes = require('./routes/verify');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Serve frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Authentication APIs
app.use('/api', setupRoutes);
app.use('/api', verifyRoutes);

// Health check
app.get('/health', (req, res) => {
    res.json({ message: 'Graphical Password Manager API is running!' });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
