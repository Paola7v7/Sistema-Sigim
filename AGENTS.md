# AGENTS.md

## Layout
- Monorepo sin workspace raíz: `backend/` (NestJS API), `frontend/` (React+Vite SPA), `documentation/`, `docker-compose.yml` (PostGIS local).
- Ejecuta comandos desde `backend/` o `frontend/` según corresponda; no hay scripts en la raíz.

## Comandos (fuente: package.json/README)
- DB local: `docker compose up -d` (Postgres 16 + PostGIS, credenciales `sigim/sigim/sigim`).
- Backend (`backend/`): `npm install` · `npm run db:generate` · `npm run db:deploy` (aplica migraciones) · `npm run db:seed` · `npm run start:dev` (http://localhost:3000/api/v1, Swagger `/docs`).
- Frontend (`frontend/`): `npm install` · `npm run dev` (http://localhost:5173, proxy `/api` -> `:3000`).
- Build/lint: backend `npm run build` / `npm run lint` (oxlint type-aware); frontend `npm run build` (`tsc -b && vite build`) / `npm run lint`.
- Tests (Vitest): backend `npm test` (`*.spec.ts` junto al código; e2e: `npm run test:e2e` con `vitest.config.e2e.ts`); frontend `npm test`. Test único: `npx vitest run src/path/to/file.spec.ts`.

## Backend (gotchas reales)
- NestJS 12 **ESM** (`"type":"module"`): imports relativos deben terminar en `.js`; no usar `__dirname` (ver `documentation/arquitectura.md`).
- API global: prefijo `api/v1`, ValidationPipe whitelist+transform+forbidNonWhitelisted, JWT+RBAC por permisos (`RequirePermissions`), rate limiting.
- Prisma: schema `backend/prisma/schema.prisma`; migración nueva en dev `npm run db:migrate`; aplicar existentes `npm run db:deploy`. Seed: `npm run db:seed` (`prisma/seed.ts`, idempotente/upserts) y `npm run db:seed:demo` (solo dev).
- Prisma CLI carga `backend/.env` por defecto. Para Supabase/producción usar `backend/.env.production` (contiene secretos: **nunca imprimir/commitear valores**); al ejecutar `prisma migrate deploy` o scripts contra Supabase, exportar `DATABASE_URL`/`DIRECT_URL` desde `.env.production` en el proceso (no depender del `.env` local).
- Dominio: `incident_reports` = reporte ciudadano; `incidents` = caso municipal. Prioridad sugerida por motor y validación humana obligatoria. Roles incluyen `ADMIN,SUPERVISOR,OPERADOR,CONSULTA,PRESIDENTE_BARRIO`.
- Evidencias: disco local `UPLOAD_DIR` o Supabase Storage si `SUPABASE_*` está configurado; nunca servir estático.

## Frontend
- React 19 + Vite + Tailwind v4 (`@tailwindcss/vite`); componentes UI locales estilo shadcn en `src/components/ui` (no dependencia shadcn CLI).
- Rutas principales: `/admin/*` (panel) y `/presidente/*` (portal presidente). API cliente en `src/services/`.

## Docs de referencia
- `README.md`, `documentation/arquitectura.md`, `documentation/base-de-datos.md`, `documentation/api.md`, `documentation/despliegue.md`, `documentation/fases.md`.
