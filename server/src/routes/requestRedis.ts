import { connectForRequests } from '../redis';

/** The one Redis connection that all web requests share. */
export const requestRedis = connectForRequests();
