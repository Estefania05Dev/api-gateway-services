# API Gateway

## Descripción
El API Gateway actúa como punto central de entrada a los microservicios. Orquesta las solicitudes, maneja logging, errores y permite que los microservicios sean accesibles de manera uniforme al frontend.

## Tecnologías
- Node.js
- Express
- TypeScript
- Docker
- Winston
- Zod

## Funcionalidades
- Enrutamiento a microservicios: Clientes, Tarjetas, Común (Notificaciones)
- Logging centralizado
- Manejo global de errores
- Orquestación de solicitudes

## Instalación
1. Clonar el repositorio:
git clone <REPO_URL>
cd customer-service

2. Instalar dependencias:
npm install

3. Configurar variables de entorno en .env:
DATABASE_URL=postgresql://user:password@localhost:5432/customers
PORT=3001

4. Inicializar la base de datos:
npx prisma migrate dev

5. Ejecutar la aplicación:
npm run dev
