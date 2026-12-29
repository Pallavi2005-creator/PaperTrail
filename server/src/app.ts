import express from 'express';
import { config } from './config';
import { ApiError } from './errors';
import { handleError } from './routes/handleError';
import { healthRouter } from './routes/health';
import { ordersRouter } from './routes/orders';
import { todayRouter } from './routes/today';
import { trackRouter } from './routes/track';

export const app = express();

app.set('trust proxy', config.trustProxy);
app.use(express.json());
app.use('/api/health', healthRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/today', todayRouter);
app.use('/api/track', trackRouter);
app.use(() => {
  throw new ApiError(404, 'NOT_FOUND', 'This address does not exist.');
});
app.use(handleError);
