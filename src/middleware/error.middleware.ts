import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';

export const errorHandler = (
  err: Error, 
  req: Request, 
  res: Response, 
  next: NextFunction
) => {
  logger.error(`Error: ${err.message}`, { stack: err.stack });
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined 
  });
};

export const notFoundHandler = (
  req: Request, 
  res: Response
) => {
  logger.warn(`Not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({ error: 'Resource not found' });
};
