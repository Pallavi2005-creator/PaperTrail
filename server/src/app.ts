import express from 'express';
import { ApiError } from './errors';
import { handleError } from './routes/handleError';
import { healthRouter } from './routes/health';
import { ordersRouter } from './routes/orders';

export const app = express();

app.use(express.json());
app.use('/api/health', healthRouter);
app.use('/api/orders', ordersRouter);
app.use(() => {
  throw new ApiError(404, 'NOT_FOUND', 'This address does not exist.');
});
app.use(handleError);
