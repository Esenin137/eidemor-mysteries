import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');

// Serve root static files (index.html, part2.html, Изображения/*, etc.)
app.use(express.static(__dirname, { dotfiles: 'ignore', index: 'index.html' }));

// Clean ASCII alias for Изображения/* so mobile WebViews and proxies never fail on Cyrillic paths
app.use('/images', express.static(path.join(__dirname, 'Изображения'), {
  dotfiles: 'ignore',
  maxAge: '1h',
}));

// Serve PWA assets and icons cleanly (keeping legacy Android/ folder intact)
app.use('/icons', express.static(path.join(__dirname, 'icons'), {
  dotfiles: 'ignore',
  maxAge: '7d',
}));
app.use('/audio', express.static(path.join(__dirname, 'audio'), {
  dotfiles: 'ignore',
  maxAge: '7d',
}));
app.get('/manifest.json', (_req, res) => {
  res.sendFile(path.join(__dirname, 'manifest.json'));
});
app.get('/sw.js', (_req, res) => {
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.join(__dirname, 'Android', 'sw.js'));
});
app.get('/icon.svg', (_req, res) => {
  res.sendFile(path.join(__dirname, 'Android', 'icon.svg'));
});

app.get('*', (req, res) => {
  if (path.extname(req.path)) {
    res.status(404).end();
    return;
  }
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
