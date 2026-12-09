import express from 'express';
import cors from 'cors';
import * as trpcExpress from '@trpc/server/adapters/express';
import dotenv from 'dotenv';
import { appRouter } from './routers/_app';
import { createContext } from './trpc';
import { askPoliticianQuestion, analyzeProblemMapper } from './services/ai';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

// tRPC middleware
app.use(
  '/trpc',
  trpcExpress.createExpressMiddleware({
    router: appRouter,
    createContext,
  })
);

app.get('/api/health', (req, res) => {
  res.send('Jagruta Backend API is running');
});

// Vercel AI SDK Streaming Endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;
    const result = await askPoliticianQuestion(messages);
    result.pipeDataStreamToResponse(res);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/ai/problem-mapper', async (req, res) => {
  try {
    const { messages, pincode } = req.body;
    const result = await analyzeProblemMapper(messages, pincode);
    result.pipeDataStreamToResponse(res);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/ai/politician-summary', async (req, res) => {
  try {
    const { prompt: politicianId } = req.body;
    const { generatePoliticianSummary } = await import('./services/ai');
    const result = await generatePoliticianSummary(politicianId);
    result.pipeDataStreamToResponse(res);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

if (process.env.NODE_ENV !== 'production') {
  app.listen(port, () => {
    console.log(`Server started on http://localhost:${port}`);
    console.log(`tRPC endpoint active at http://localhost:${port}/trpc`);
  });
}

export default app;
