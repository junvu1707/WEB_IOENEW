import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'app', 'src', 'main', 'assets', 'www');

function createServer() {
  const app = express();
  app.use(express.static(PUBLIC_DIR));
  app.use((_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  });
  return app;
}

const app = createServer();
app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
