import { app } from './app';
import { config } from './config';

app.listen(config.port, (error) => {
  if (error) throw error;
  console.log(`API on http://localhost:${config.port} (today is ${config.today})`);
});
