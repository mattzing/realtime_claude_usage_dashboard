import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { config, validateConfig } from './config.js';
import { apiRouter } from './routes/api.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/api', apiRouter);

// SPA fallback
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

const validation = validateConfig();
if (!validation.valid) {
  console.warn(`\n⚠  ${validation.error}\n`);
  console.warn('The dashboard will start but API calls will fail until configured.\n');
}

app.listen(config.port, () => {
  console.log(`\n  Claude Usage Dashboard running at http://localhost:${config.port}\n`);
});
