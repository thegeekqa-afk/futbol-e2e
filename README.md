# ⚽ futbol-e2e — Automatización de pruebas para Elite Football Explorer

Suite de **Playwright + TypeScript** para [futbol1.geekqa.net](https://futbol1.geekqa.net/) con 4 capas: **funcional E2E, API, accesibilidad y regresión visual**. Usa Page Object Model con componentes, fixtures tipadas, contratos con Zod y mocks deterministas.

📋 Plan completo, matriz de casos y hallazgos: [`TEST_PLAN.md`](./TEST_PLAN.md)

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
├── TEST_PLAN.md                # estrategia, matriz de casos, riesgos, hallazgos
├── src/
│   ├── config/env.ts           # configuración centralizada (.env) + reglas de negocio
│   ├── api/                    # clientes de API (Template Method sobre APIRequestContext)
│   │   ├── BaseApi.ts          #   envío, tiempos, parseo y validación de contrato
│   │   ├── TeamsApi.ts
│   │   └── CommentsApi.ts
│   ├── schemas/                # contratos Zod (Team, Comment, RecentComment…)
│   ├── pages/                  # Page Objects
│   │   ├── BasePage.ts
│   │   ├── HomePage.ts
│   │   └── TeamDetailPage.ts
│   ├── components/             # Page Component Objects reutilizables
│   │   ├── TeamCard.ts  FilterBar.ts  Pagination.ts
│   │   ├── ActivityFeed.ts  VotesChart.ts
│   │   └── CommentForm.ts  CommentList.ts
│   ├── fixtures/index.ts       # test extendido: pages, APIs, mocks, apiTeams, guardia @write
│   ├── mocks/ApiMocker.ts      # Facade sobre page.route (API + imágenes externas)
│   ├── builders/CommentBuilder.ts  # Builder de datos de prueba
│   └── utils/
│       ├── oracle.ts           # oráculo: resultado esperado según reglas de negocio
│       ├── a11y.ts             # wrapper axe-core + baseline de violaciones conocidas
│       └── knownBug.ts         # bugs conocidos como test.fail anotado
├── tests/
│   ├── api/                    # contrato, reglas, negativos, seguridad, SLA
│   ├── e2e/                    # home, búsqueda/filtros, paginación, detalle, muro, resiliencia
│   ├── a11y/                   # axe WCAG 2.1 AA + teclado + semántica
│   └── visual/                 # toHaveScreenshot con datos mock
├── test-data/mocks/            # teams.json, comments.json, placeholder.svg
└── .github/workflows/playwright.yml
```

### Patrones de diseño aplicados

| Patrón | Dónde | Para qué |
|---|---|---|
| **Page Object + Page Component Object** | `pages/`, `components/` | Los locators viven en un solo lugar; los tests hablan el lenguaje del negocio |
| **Fixtures (Dependency Injection)** | `fixtures/index.ts` | Cada test recibe `homePage`, `teamsApi`, `mock`, `apiTeams`… ya construidos |
| **Template Method** | `api/BaseApi.ts` | Envío, medición y validación comunes; los clientes concretos solo declaran endpoints |
| **Builder** | `builders/CommentBuilder.ts` | Datos válidos por defecto, variaciones explícitas para casos negativos |
| **Facade** | `mocks/ApiMocker.ts` | API simple sobre `page.route` para mockear respuestas, errores y capturar payloads |
| **Test Oracle** | `utils/oracle.ts` | El resultado esperado se calcula desde la API y no se hardcodea (los datos de prod cambian) |
| **Data-driven** | negativos de API, ligas, ratings | Un caso por dato sin duplicar código |

## 🏷️ Tags

`@smoke` · `@regression` · `@api` · `@a11y` · `@visual` · `@write` · `@negative` · `@security` · `@mobile`

```bash
npx playwright test --grep "@smoke|@a11y"
npx playwright test --grep-invert @write
```

## 🐞 Bugs conocidos

Se codifican con `knownBug(id, descripción)`, que llama a `test.fail()` y agrega una anotación `issue`. Mientras el bug exista, el test cuenta como **esperado**. Cuando se corrige, Playwright reporta *"expected to fail but passed"* para que quites la marca. Ver la lista completa en `TEST_PLAN.md §6`.

## 🖼️ Regresión visual

- API, feed e imágenes externas **mockeadas** (`ApiMocker.all()` + `stubExternalImages()`), con animaciones congeladas. Así los snapshots no cambian cuando la comunidad vota.
- Los baselines dependen del SO (`-linux`, `-darwin`, `-win32`). Generalos en el mismo entorno donde los comparas; lo recomendado es CI con `workflow_dispatch → visual-update`.

## ♿ Accesibilidad

`scanA11y()` corre axe con WCAG 2.1 A/AA, adjunta el JSON al reporte y **solo falla ante violaciones nuevas** críticas o serias. Las ya conocidas están en `KNOWN_A11Y_ISSUES` (en `src/utils/a11y.ts`): cuando corrijas una, sácala de ahí.

## ⚙️ Variables de entorno

| Variable | Default | Descripción |
|---|---|---|
| `BASE_URL` | `https://futbol1.geekqa.net` | URL bajo prueba |
| `ALLOW_WRITE` | `false` | Habilita los tests `@write` |
| `API_SLA_MS` | `2000` | Umbral de tiempo de respuesta |
| `CROSS_BROWSER` | `false` | Agrega los proyectos `firefox` y `webkit` |
| `RUN_ID` | timestamp | Sufijo de los datos creados |

## 💡 Recomendaciones para la app

Agregar `data-testid` y rutas reales (`/team/:id`) haría los locators más robustos y las pruebas más rápidas. Ver `TEST_PLAN.md §10`.
