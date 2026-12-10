# kata.ianexora.com

Código del blog de NBI (Nexora Business Intelligence) y su newsletter: artículos, guías y casos, herramientas que funcionan en el navegador y un correo semanal con doble opt-in. En producción en [ianexora.com/blog](https://ianexora.com/blog) (antes kata.ianexora.com, que redirige con 301).

Las noticias diarias sobre IA salieron de este blog el 27-nov-2026: viven en [kataivanovych.com/noticias](https://kataivanovych.com/noticias), y sus URLs antiguas redirigen allí con 301 (`src/config/migracion.ts`).

## Arrancar

```bash
npm ci
npm run dev        # Velite (contenido) + Next, en paralelo
```

Sin variables de entorno el sitio arranca igual. Las rutas que usan Supabase o Resend responden con un error controlado hasta que se configuran (ver `.env.example`).

## Comprobar

```bash
npm run verify     # typecheck + eslint + tests (node:test)
npm run build      # velite build --strict + next build
```

## Contenido

- `content/posts/`: artículos (MDX, validados por Velite).
- `content/newsletters/`, `content/emails/`: newsletter y secuencia de bienvenida.
- `content/bitacora/`: la bitácora pública del sitio.

## Automatizaciones (`.github/workflows/`)

- **YouTube** y **Semanal**: abren un PR con el borrador; una persona lo revisa antes de publicar.
- **CI** e **IndexNow**: verificación en cada cambio y aviso a buscadores.

Secretos que necesitan (solo nombres): `CLAUDE_CODE_OAUTH_TOKEN`; para LinkedIn, `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_PERSON_ID` y `LINKEDIN_TOKEN_EXPIRES`.
