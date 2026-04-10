import express from 'express';
import cors from 'cors';
import stockRouter from './routes/stock.js';
import { startPrefetch, syncIncrementalUpdate } from './services/prefetch.js';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.use('/api/stock', stockRouter);

app.listen(PORT, async () => {
  console.log(`Server started on http://localhost:${PORT}`);
  await syncIncrementalUpdate();
  startPrefetch().catch(err => console.error('[Prefetch] Error:', err));
});

// Graceful shutdown — ensures Ctrl+C fully exits on Windows
process.on('SIGINT', () => { process.exit(0); });
process.on('SIGTERM', () => { process.exit(0); });

export default app;
