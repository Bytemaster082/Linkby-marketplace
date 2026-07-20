import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.ts';
import productRoutes from './routes/products.ts';
import offerRoutes from './routes/offers.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT ?? '3001', 10);

const app = express();

app.use(cors());
app.use(express.json());

// Serve uploaded images as static files so the frontend can display them
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/products', offerRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'An unexpected error occurred' });
});

// Start
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`API docs: POST /api/auth/login`);
  console.log(`API docs: GET|POST /api/products`);
  console.log(`API docs: GET /api/products/:id`);
  console.log(`API docs: POST /api/products/:id/purchase`);
  console.log(`API docs: POST /api/products/:id/offers`);
  console.log(`API docs: POST /api/products/:id/offers/:offerId/counter`);
  console.log(`API docs: POST /api/products/:id/offers/:offerId/accept`);
});

export default app;