import cookieParser from 'cookie-parser';
import express from 'express';
import { config } from './config';
import { ApiError } from './errors';
import { authRouter } from './routes/auth';
import { handleError } from './routes/handleError';
import { healthRouter } from './routes/health';
import { notificationsRouter } from './routes/notifications';
import { ordersRouter } from './routes/orders';
import { requireStaff } from './routes/requireStaff';
import { todayRouter } from './routes/today';
import { trackRouter } from './routes/track';

export const app = express();

app.set('trust proxy', config.trustProxy);
app.use(express.json());
app.use(cookieParser());
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
// Customers have no account.
app.use('/api/track', trackRouter);

app.use('/api/notifications', requireStaff, notificationsRouter);
app.use('/api/orders', requireStaff, ordersRouter);
app.use('/api/today', requireStaff, todayRouter);
app.use(() => {
  throw new ApiError(404, 'NOT_FOUND', 'This address does not exist.');
});
app.use(handleError);
