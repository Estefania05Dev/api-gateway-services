import express, { RequestHandler } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createProxyMiddleware } from 'http-proxy-middleware';
import dotenv from 'dotenv';
import logger from './utils/logger';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import type { IncomingMessage, ServerResponse } from 'http';

dotenv.config();

const app = express();

// Middleware básico
app.use(helmet());
app.use(cors());
app.use(express.json());

// Middleware de logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.originalUrl}`);
  next();
});

// Definición correcta del tipo
type ProxyMiddleware = RequestHandler & {
  on?: (
    event: 'error',
    listener: (err: Error, req: IncomingMessage, res: ServerResponse) => void
  ) => void;
};

// Configuración de servicios
const services = [
  {
    name: 'customers',
    path: '/api/customers',
    targetUrl: process.env.CUSTOMER_SERVICE_URL || 'http://localhost:3001',
    apiPath: '/api' // Ruta base en el servicio de destino
  },
  {
    name: 'cards',
    path: '/api/cards',
    targetUrl: process.env.CARD_SERVICE_URL || 'http://localhost:3002',
    apiPath: '/api' // Ruta base en el servicio de destino
  },
  {
    name: 'common',
    path: '/api/common',
    targetUrl: process.env.COMMON_SERVICE_URL || 'http://localhost:3003',
    apiPath: '/api' // Ruta base en el servicio de destino
  }
];

// Configurar rutas especiales para las rutas base sin barra final
services.forEach(service => {
  // Ruta exacta sin barra final (ej: /api/customers)
  app.get(service.path, (req, res, next) => {
    logger.info(`Special handling for base path: ${service.path}`);
    
    // Crear un proxy específico para esta ruta
    const proxy = createProxyMiddleware({
      target: service.targetUrl,
      changeOrigin: true,
      pathRewrite: { [`^${service.path}`]: service.apiPath },
      logger: {
        info: (msg: string) => logger.info(`[Proxy-${service.name}-Base] ${msg}`),
        error: (msg: string) => logger.error(`[Proxy-${service.name}-Base] ${msg}`),
        debug: (msg: string) => logger.debug ? logger.debug(`[Proxy-${service.name}-Base] ${msg}`) : null,
        warn: (msg: string) => logger.warn(`[Proxy-${service.name}-Base] ${msg}`)
      }
    });
    
    // Aplicar el proxy
    proxy(req, res, next);
  });
});

// Configurar los proxies para las rutas con barra final y subrutas
services.forEach(service => {
  app.use(
    `${service.path}/`,
    (req, res, next) => {
      // Guardar la URL original
      const originalUrl = req.url;
      
      // Si la URL es exactamente '/', dirigir a la ruta base del API
      if (originalUrl === '/' || originalUrl === '') {
        req.url = service.apiPath;
      } else {
        // Para otras rutas, añadir la ruta base del API
        req.url = `${service.apiPath}${originalUrl}`;
      }
      
      logger.info(`[${service.name}] Modified URL: ${originalUrl} -> ${req.url}`);
      
      next();
    },
    createProxyMiddleware({
      target: service.targetUrl,
      changeOrigin: true,
      // No necesitamos pathRewrite porque ya modificamos req.url manualmente
      logger: {
        info: (msg: string) => logger.info(`[Proxy-${service.name}] ${msg}`),
        error: (msg: string) => logger.error(`[Proxy-${service.name}] ${msg}`),
        debug: (msg: string) => logger.debug ? logger.debug(`[Proxy-${service.name}] ${msg}`) : null,
        warn: (msg: string) => logger.warn(`[Proxy-${service.name}] ${msg}`)
      }
    }) as unknown as ProxyMiddleware
  );
});

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    timestamp: new Date().toISOString()
  });
});

// Endpoint para verificar el estado de todos los servicios
app.get('/health/services', async (req, res) => {
  const results: Record<string, any> = {};
  let allServicesUp = true;
  
  // Verificar cada servicio
  for (const service of services) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000); // Timeout de 3 segundos
      
      const response = await fetch(`${service.targetUrl}/health`, { 
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        const data = await response.json();
        results[service.name] = { 
          status: 'UP',
          details: data
        };
      } else {
        allServicesUp = false;
        results[service.name] = { 
          status: 'DOWN',
          statusCode: response.status,
          statusText: response.statusText
        };
      }
    } catch (error: any) {
      allServicesUp = false;
      results[service.name] = { 
        status: 'DOWN',
        error: error.name,
        message: error.message
      };
    }
  }
  
  res.json({
    status: allServicesUp ? 'UP' : 'DEGRADED',
    timestamp: new Date().toISOString(),
    services: results
  });
});

// Manejadores de errores
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
