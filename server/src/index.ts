import mongoose from 'mongoose';
import { app } from './app.js';
import { config } from './config.js';

try {
  await mongoose.connect(config.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const server = app.listen(config.PORT, '127.0.0.1');
  server.once('listening', () => {
    console.log(`OrderDesk: http://127.0.0.1:${config.PORT}`);
  });

  const shutdown = () => {
    const timer = setTimeout(() => process.exit(1), 10000);
    timer.unref();
    server.close(() => {
      void mongoose.disconnect().then(() => process.exit(0));
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  server.on('error', (error) => {
    console.error('Không khởi động được HTTP server:', error.message);
    void mongoose.disconnect().then(() => process.exit(1));
  });
} catch (error) {
  console.error('Không kết nối được MongoDB. Kiểm tra MONGODB_URI và chạy npm run db:up.');
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
