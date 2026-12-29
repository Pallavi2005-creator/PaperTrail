import express, { type ErrorRequestHandler } from 'express';
import { healthRouter } from './routes/health';

export const app = express();

app.use(express.json());
app.use('/api/health', healthRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Express only treats this as an error handler if it has four arguments.
const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Something went wrong' });
};
app.use(handleError);
