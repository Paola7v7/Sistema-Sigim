# SIGIM · Sistema Integral de Gestión de Incidencias Municipales

Plataforma para el **GAD Municipal Francisco de Orellana** que permite a la ciudadanía reportar problemas de la ciudad y a los funcionarios municipales clasificarlos, priorizarlos, asignarlos y darles seguimiento hasta su resolución.

## Stack

| Capa | Tecnología |
| --- | --- |
| Frontend | React + TypeScript + Vite + Tailwind CSS + shadcn/ui (componentes propios estilo shadcn) + React Router + Recharts + React Hook Form + Zod + Leaflet |
| Backend | Node.js + NestJS + TypeScript + API REST + JWT/RBAC + rate limiting + Swagger |
| Base de datos | PostgreSQL + PostGIS + Prisma ORM |
| Mapas | Leaflet + React Leaflet + OpenStreetMap |
| Infraestructura | Docker (PostGIS), variables de entorno, Git |

## Estructura

```
/frontend        Aplicación React (panel administrativo + portal ciudadano)
/backend         API NestJS + Prisma (esquema, migraciones y seed)
/documentation   Documentación técnica del sistema
/docker-compose.yml  PostgreSQL 16 + PostGIS 3.4 para desarrollo
/odd/tasks       Especificaciones y seguimiento de tareas del proyecto
```

## Puesta en marcha (desarrollo)

### 1. Base de datos (requiere Docker)

```bash
docker compose up -d
```

### 2. Backend

```bash
cd backend
cp .env.example .env        # ajusta credenciales locales
npm install
npm run db:deploy          # aplica la migración inicial (PostGIS incluido)
npm run db:seed            # datos iniciales: roles, permisos, categorías, dependencias, admin
npm run db:seed:demo       # opcional: incidencias demo para poblar el dashboard
npm run start:dev         # API en http://localhost:3000/api/v1 · Swagger en /docs
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173 (proxy /api → :3000)
```

### 4. Pruebas

```bash
cd backend && npm test    # Vitest: motor de prioridades y validación de configuración
cd frontend && npm test   # Vitest: agrupación del mapa, formato y etiquetas
```

## Estado por fases

Ver [`documentation/fases.md`](documentation/fases.md). Las fases 1–6 están implementadas, verificadas y documentadas.

## Documentación

- [Arquitectura](documentation/arquitectura.md)
- [Base de datos](documentation/base-de-datos.md)
- [API](documentation/api.md)
- [Fases](documentation/fases.md)
- [Despliegue](documentation/despliegue.md)
