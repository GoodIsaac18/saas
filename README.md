# SaaS de catálogos no-code

Base inicial de la Fase 1:

- Next.js con SSR para storefront y dashboard.
- Supabase como auth y base de datos centralizada.
- RLS estricta por `tenant_id`.
- Bootstrap de tenant mediante RPC segura.

## Instalación

1. Copia `.env.example` a `.env.local` y completa las claves.
2. Instala dependencias:

```bash
npm install
```

3. Ejecuta la base de datos en Supabase con el archivo `supabase/migrations/0001_phase1.sql`.
4. Levanta el proyecto:

```bash
npm run dev
```

## Flujo de fase 1

- `/login`: autenticación.
- `/dashboard`: onboarding o acceso privado.
- `supabase/migrations/0001_phase1.sql`: tablas, funciones y políticas RLS.