# ⚽ futbol-e2e — Automatización de pruebas para Elite Football Explorer

Suite de automatización con **Playwright + TypeScript** para [Elite Football Explorer](https://futbol1.geekqa.net/). Cubre pruebas funcionales E2E, API, accesibilidad y regresión visual mediante Page Objects, Component Objects, fixtures tipadas, contratos Zod y datos mock deterministas.

📋 Estrategia y matriz de casos: [`TEST_PLAN.md`](./TEST_PLAN.md)

## 🚀 Inicio rápido

```bash
npm ci
npx playwright install chromium
cp .env.example .env

npm test                    # todo (api + chromium + mobile + visual)
npm run test:smoke          # solo @smoke
npm run test:api            # API
npm run test:e2e            # funcional (desktop + mobile)
npm run test:a11y           # accesibilidad
npm run test:visual:update  # 1ª vez: genera los baselines visuales
npm run test:visual         # compara contra los baselines
npm run report              # abre el reporte HTML
```

> ⚠️ **Pruebas que escriben en producción** (`@write`): se omiten por defecto. Para correrlas usa `npm run test:write` (pone `ALLOW_WRITE=true`). Los registros que crean llevan el prefijo `QA-AUTO <runId>`.

## 🏗️ Arquitectura

```
futbol-e2e/
├── playwright.config.ts        # proyectos: api · chromium · mobile · visual (+ firefox/webkit)
├── TEST_PLAN.md                # estrategia y matriz de casos
├── src/
│   ├── config/env.ts           # configuración centralizada (.env) + reglas de negocio
│   ├── api/                    # clientes API
│   │   ├── BaseApi.ts
│   │   ├── TeamsApi.ts
│   │   └── CommentsApi.ts
│   ├── schemas/                # contratos Zod
│   ├── pages/                  # Page Objects
│   ├── components/             # Component Objects
│   ├── fixtures/index.ts       # fixtures y datos compartidos
│   ├── mocks/ApiMocker.ts      # mocks de API e imágenes
│   ├── builders/CommentBuilder.ts
│   └── utils/                  # oráculos, accesibilidad y bugs conocidos
├── tests/
│   ├── api/
│   ├── e2e/
│   ├── a11y/
│   └── visual/
├── test-data/mocks/
└── .github/workflows/playwright.yml
```

### Patrones de diseño aplicados

| Patrón | Dónde | Para qué |
|---|---|---|
| **Page Object + Component Object** | `pages/`, `components/` | Centraliza locators y acciones reutilizables |
| **Fixtures** | `fixtures/index.ts` | Inyecta páginas, APIs y mocks en cada prueba |
| **Template Method** | `api/BaseApi.ts` | Centraliza envío, medición y validación |
| **Builder** | `builders/CommentBuilder.ts` | Construye datos válidos y casos negativos |
| **Facade** | `mocks/ApiMocker.ts` | Simplifica rutas mockeadas y respuestas deterministas |
| **Test Oracle** | `utils/oracle.ts` | Deriva resultados esperados desde datos de la API |
| **Data-driven** | negativos de API, ligas y ratings | Ejecuta casos parametrizados sin duplicar código |

## 🏷️ Tags

`@smoke` · `@regression` · `@api` · `@a11y` · `@visual` · `@write` · `@negative` · `@security` · `@mobile`

```bash
npx playwright test --grep "@smoke|@a11y"
npx playwright test --grep-invert @write
```

## 🐞 Bugs conocidos

Los casos conocidos se marcan con `knownBug(id, descripción)`, mediante `test.fail()` y una anotación `issue`. Mientras el comportamiento persista, la prueba queda como resultado esperado.

## 🖼️ Regresión visual

- API, feed e imágenes externas se mockean con datos deterministas.
- Las animaciones se deshabilitan durante las comparaciones.
- Los baselines dependen del sistema operativo y pueden actualizarse desde GitHub Actions.

## ♿ Accesibilidad

Las pruebas usan axe-core con WCAG 2.1 A/AA. Se generan resultados durante la ejecución y solo se consideran violaciones nuevas fuera del baseline conocido.

## ⚙️ Variables de entorno

| Variable | Default | Descripción |
|---|---|---|
| `BASE_URL` | `https://futbol1.geekqa.net` | URL bajo prueba |
| `ALLOW_WRITE` | `false` | Habilita las pruebas `@write` |
| `API_SLA_MS` | `2000` | Umbral de tiempo de respuesta |
| `CROSS_BROWSER` | `false` | Agrega Firefox y WebKit |
| `RUN_ID` | timestamp | Sufijo de los datos creados |
