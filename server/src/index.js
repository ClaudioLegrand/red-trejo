const express = require('express');
const cors = require('cors');
require('dotenv').config();

const rutasPublicas = require('./routes/publico');

const app = express();
app.use(cors());
app.use(express.json());

// Todas las rutas públicas quedan bajo /api/...
app.use('/api', rutasPublicas);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor de Red Trejo corriendo en http://localhost:${PORT}`);
});