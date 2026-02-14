require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { google } = require('googleapis');
const path = require('path');

const app = express();
app.use(cors()); // Permite conexiones externas (Celular)
app.use(express.json());

// --- CONFIGURACIÓN DRIVE ---
const KEY_FILE_PATH = path.join(__dirname, 'credentials.json');
const ROOT_FOLDER_ID = process.env.ROOT_FOLDER_ID;

if (!ROOT_FOLDER_ID) {
  console.error("ERROR: No se encontró ROOT_FOLDER_ID en el archivo .env");
  process.exit(1); // Detiene el servidor si falta el ID
}

// Autenticación inicial
const auth = new google.auth.GoogleAuth({
  keyFile: KEY_FILE_PATH,
  scopes: ['https://www.googleapis.com/auth/drive'],
});
const drive = google.drive({ version: 'v3', auth });

app.get('/api/files', async (req, res) => {
  try {
    // Si la app envía un ID, lo usamos. Si no, usamos el ROOT.
    const folderId = req.query.folderId || ROOT_FOLDER_ID;

    console.log(`Petición recibida para carpeta: ${folderId}`);

    const response = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields: 'files(id, name, mimeType, webViewLink, thumbnailLink)',
      pageSize: 100,
    });

    // Limpiamos los datos para enviarlos bonitos a la App
    const archivos = response.data.files.map(file => ({
        id: file.id,
        name: file.name,
        type: file.mimeType === 'application/vnd.google-apps.folder' ? 'folder' : 'file', // Etiqueta simple
        link: file.webViewLink,
        mimeType: file.mimeType
    }));

    res.json(archivos); // Enviamos la respuesta JSON

  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// --- INICIAR SERVIDOR ---
const PORT = process.env.PORT || 8000; // Usa el puerto de Render O el 8000
app.listen(PORT, () => {
  console.log(`Servidor corriendo en el puerto ${PORT}`);
});