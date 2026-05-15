const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.FRONTEND_PORT || 3000;

app.use(cors());
app.use(express.static(path.join(__dirname, 'src/frontend')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'src/frontend/index.html'));
});

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'src/frontend/index.html'));
});

app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════╗
║   DocEngine-X Frontend Server  ║
║        Port: ${PORT}           ║
╚════════════════════════════════╝
    `);
    console.log(`Abre tu navegador en http://localhost:${PORT}`);
});
