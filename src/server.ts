import app from './app';
import logger from './utils/logger';

const PORT = process.env.PORT || 3000;

// Aquí arrancas tu aplicación Express en el puerto indicado
const server = app.listen(PORT, () => {
  logger.info(`API Gateway running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Manejas la señal SIGTERM (cuando se apaga el servidor, ej. con Docker o pm2)
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    logger.info('HTTP server closed');
  });
});

// Exportas el server (útil para testing u orquestación)
export default server;
