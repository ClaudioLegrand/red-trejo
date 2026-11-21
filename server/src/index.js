const express = require('express');
const cors = require('cors');
require('dotenv').config();
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// Ruta de prueba: trae las categorías directo desde Aiven
app.get('/api/categorias', async (req, res) => {
  try {
    const [filas] = await pool.query('SELECT * FROM categorias WHERE activa = TRUE ORDER BY tipo, orden');
    res.json(filas);
  } catch (error) {
    console.error('Error al consultar categorías:', error);
    res.status(500).json({ error: 'Error al conectar con la base de datos' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor de Red Trejo corriendo en http://localhost:${PORT}`);
});