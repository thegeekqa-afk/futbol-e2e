# Plan de Automatización de Pruebas — Elite Football Explorer

**SUT:** https://futbol1.geekqa.net/ · **Repo app:** `thegeekqa-afk/futbol` · **Framework:** Playwright + TypeScript

## 1. Objetivo

Asegurar la calidad funcional, de accesibilidad, visual y de contrato de la API de *Elite Football — Champions & Libertadores World Explorer* con una suite automatizada mantenible (POM + componentes), ejecutable en local y en CI, que **no contamine producción** por defecto.

## 2. Arquitectura del SUT (resumen)

| Capa | Detalle | Impacto en testing |
|---|---|---|
| Frontend | SPA React 19 sin router: la vista de detalle reemplaza al home (la URL no cambia) | No hay deep links → el detalle se abre siempre desde el home |
| Estado | Búsqueda, filtros y página viven en memoria | Recargar resetea el estado |
| Backend | Express + MySQL. `GET /api/teams`, `GET /api/comments/recent`, `GET /api/comments/:teamId`, `POST /api/comments` | `voteCount` = nº de comentarios del equipo |
| Fallbacks | Si `/api/teams` falla, el front usa datos locales (`data.ts`); si fallan comentarios, devuelve `[]` | Probados con `page.route` |
| Datos | Producción compartida, votos/comentarios cambian en vivo | Visual y resiliencia usan **datos mockeados deterministas** |

Sin `data-testid` → los locators usan roles, placeholders y texto (ver *Recomendaciones*).

## 3. Alcance

**En alcance**
- Home: header y contador (equipos · votos), feed "Actividad Global", gráfico Top 10 por votos, buscador, filtros liga/país, grid de tarjetas, paginación (24/página).
- Detalle de club: datos, estadio, referentes, trofeos, Volver, "Votar por este club" → scroll al muro.
- Muro de fans: listado, estado vacío, formulario (validaciones, rating 1–5, país por defecto "Fan"), envío y refresco.
- API: contrato (schemas Zod), reglas de negocio, negativos, tiempos de respuesta, seguridad básica.
- Accesibilidad WCAG 2.1 AA (axe-core) + teclado.
- Regresión visual (home, filtros, detalle, mobile).

**Fuera de alcance:** carga/estrés, pentest, compatibilidad Safari real (se cubre WebKit opcional), contenido de CDNs de terceros.

## 4. Estrategia y niveles

| Tipo | Herramienta | Datos | Proyecto Playwright | Tags |
|---|---|---|---|---|
| API | `APIRequestContext` + Zod | Prod (solo lectura) | `api` | `@api` |
| Funcional E2E | Page Objects + componentes | Prod (lectura) + mocks para escritura/errores | `chromium`, `mobile` | `@smoke` `@regression` |
| Accesibilidad | `@axe-core/playwright` + teclado | Prod | `chromium` | `@a11y` |
| Visual | `toHaveScreenshot` | **100% mockeada** (API, imágenes, feed) | `visual` | `@visual` |
| Escritura real | API + UI | Prod (crea registros) | cualquiera | `@write` (opt-in con `ALLOW_WRITE=true`) |

**Política de datos:** las pruebas que envían comentarios interceptan el `POST` (`page.route`) y validan el payload. Solo con `ALLOW_WRITE=true` se escribe en la BD, y los registros llevan el prefijo `QA-AUTO <runId>` para identificarlos.

**Bugs conocidos:** cada bug se codifica como prueba con `test.fail()` y anotación `issue`. La suite queda en verde mientras el bug exista. Cuando alguien lo corrige, Playwright marca la prueba como "pasó inesperadamente" para que se quite el `test.fail`.

## 5. Matriz de casos

### 5.1 Funcionales (UI)
| ID | Caso | Prioridad | Tag |
|---|---|---|---|
| HOME-01 | Home carga: título, header "N Gigantes • M Votos" coincide con la API | Alta | @smoke |
| HOME-02 | Grid muestra 24 tarjetas en página 1, ordenadas por títulos desc | Alta | @smoke |
| HOME-03 | Datos de tarjeta (títulos, ediciones, votos, liga UCL/LIB) = API | Alta | @regression |
| HOME-04 | Gráfico Top votos muestra ≤10 equipos con votos > 0 | Media | @regression |
| HOME-05 | Feed "Actividad Global" lista los comentarios de `/recent` | Media | @regression |
| SRCH-01 | Buscar por nombre (case-insensitive) filtra tarjetas | Alta | @smoke |
| SRCH-02 | Buscar por país filtra | Media | @regression |
| SRCH-03 | Búsqueda sin resultados → grid vacío y sin paginación | Media | @regression |
| SRCH-04 | Buscar por **jugador** (el placeholder lo promete) | Media | @known-bug |
| FILT-01 | Filtro liga Champions / Libertadores | Alta | @regression |
| FILT-02 | Filtro país (opciones = países únicos de la API, ordenados) | Alta | @regression |
| FILT-03 | Filtros combinados + búsqueda | Media | @regression |
| PAG-01 | Nº de páginas = ceil(total/24); prev deshabilitado en p.1, next en la última | Alta | @regression |
| PAG-02 | Navegar con números / flechas cambia el contenido | Media | @regression |
| PAG-03 | Cambiar un filtro vuelve a página 1 | Media | @regression |
| DET-01 | Clic en tarjeta abre detalle con datos del equipo | Alta | @smoke |
| DET-02 | Volver regresa al home y refresca los datos | Alta | @regression |
| DET-03 | "Votar por este club" hace scroll al muro | Media | @regression |
| DET-04 | Sin scroll horizontal en el detalle (comentarios largos) | Media | @known-bug |
| CMT-01 | Listado del muro = `GET /api/comments/:id` (orden desc) | Alta | @regression |
| CMT-02 | Estado vacío cuando no hay comentarios | Media | @regression |
| CMT-03 | Envío válido: payload correcto, form se resetea, refetch | Alta | @smoke |
| CMT-04 | País vacío → se envía `"Fan"` | Media | @regression |
| CMT-05 | Rating seleccionado se envía (1–5) | Media | @regression |
| CMT-06 | Campos requeridos vacíos o solo espacios → no se envía | Alta | @regression |
| CMT-07 | Error 500 en POST → alerta de error, el form conserva datos | Media | @regression |
| CMT-08 | Envío real E2E (crea registro) | Media | @write |
| RES-01 | `/api/teams` 500 → fallback a datos locales | Media | @regression |
| RES-02 | `/api/comments/recent` falla → feed oculto, home funcional | Baja | @regression |
| RES-03 | Error al cargar comentarios muestra mensaje de error y "Reintentar" | Media | @known-bug |

### 5.2 API
| ID | Caso | Tag |
|---|---|---|
| API-T01 | `GET /api/teams` 200, JSON, schema válido | @smoke |
| API-T02 | Ids únicos, ≥1 equipo, ligas ∈ {champions, libertadores} | @regression |
| API-T03 | Orden: cups desc, participations desc | @regression |
| API-T04 | Reglas: cups ≥ 0, participations ≥ cups, founded ∈ [1850, año actual], colores hex, countryCode ISO-2 | @regression |
| API-T05 | `voteCount` = nº de comentarios del equipo | @regression |
| API-T06 | Tiempo de respuesta < umbral (`API_SLA_MS`) | @regression |
| API-C01 | `GET /api/comments/recent` ≤10, schema, orden desc, incluye team_name/logo | @smoke |
| API-C02 | `GET /api/comments/:id` schema, todos del mismo equipo, orden desc | @regression |
| API-C03 | Equipo inexistente / id no numérico → `200 []` | @regression |
| API-C04 | `POST` válido → 201 `{id, status:'success'}` y aparece en GET | @write |
| API-N01..N05 | `POST` con rating 0/6, campos vacíos, textos > 500, team inexistente → debe ser 400 | @write @known-bug |
| API-S01 | Errores no exponen detalles internos de la BD | @write @known-bug |
| API-S02 | Headers: no `X-Powered-By` | @known-bug |

### 5.3 Accesibilidad
| ID | Caso |
|---|---|
| A11Y-01 | Home sin violaciones WCAG 2.1 A/AA críticas/serias **nuevas** (las conocidas quedan en baseline) |
| A11Y-02 | Detalle + formulario igual |
| A11Y-03 | `lang="es"`, un solo `h1`, landmarks header/main/footer |
| A11Y-04 | Tarjetas de equipo operables con teclado (Tab + Enter) | @known-bug |
| A11Y-05 | Botones de estrellas y flechas de paginación con nombre accesible | @known-bug |
| A11Y-06 | Labels del formulario asociados a sus inputs | @known-bug |

### 5.4 Visual
| ID | Caso |
|---|---|
| VIS-01 | Home completa (datos mock), desktop 1440 |
| VIS-02 | Home filtrada (Libertadores + Brazil) |
| VIS-03 | Búsqueda sin resultados |
| VIS-04 | Tarjeta de equipo (componente) |
| VIS-05 | Detalle de club + muro con comentarios |
| VIS-06 | Muro vacío |
| VIS-07 | Home mobile (Pixel 7) |

## 6. Hallazgos detectados durante el análisis

| # | Hallazgo | Severidad | Prueba |
|---|---|---|---|
| 1 | Credenciales MySQL en repos públicos (`server.js`, `INSTALL.md`) | **Crítica** | Fuera de suite: rotar claves |
| 2 | `POST /api/comments` sin validación server-side (rating, longitudes, campos vacíos) | Alta | API-N* |
| 3 | Errores 500 devuelven `error.message` de MySQL | Media | API-S01 |
| 4 | Búsqueda dice "club, jugador o país" pero no busca jugadores | Media | SRCH-04 |
| 5 | Detalle con scroll horizontal (~4900px) por comentarios largos sin `break-words` | Media | DET-04 |
| 6 | Estado de error del muro inalcanzable (el service traga el error y devuelve `[]`) | Baja | RES-03 |
| 7 | A11y: tarjetas `div` con `onClick` (sin teclado), botones sin nombre, labels sin `for`, selects sin label | Alta (a11y) | A11Y-04..06 |
| 8 | Header `X-Powered-By: Express` expuesto | Baja | API-S02 |
| 9 | Datos de prueba de QA visibles en producción (feed público) | Media | Política `@write` + prefijo |

## 7. Entornos, ejecución y CI
- `BASE_URL` configurable (`.env`). Por defecto: producción.
- Proyectos: `api`, `chromium`, `mobile`, `visual` (+ `firefox`/`webkit` opcionales con `CROSS_BROWSER=true`).
- Reintentos: 1 local / 2 en CI. Traces, videos y screenshots solo en fallos.
- Reportes: HTML + JUnit (CI) + resultados de axe adjuntos como JSON.
- GitHub Actions: smoke en cada push/PR; regresión completa nightly. Los baselines visuales se generan en Linux (CI) para evitar diferencias de SO.

## 8. Criterios de entrada/salida
- **Entrada:** sitio disponible (healthcheck `GET /api/teams` = 200).
- **Salida:** 100% de `@smoke` en verde; 0 violaciones a11y críticas nuevas; 0 diffs visuales no aprobados; bugs conocidos rastreados con `test.fail`.

## 9. Riesgos
| Riesgo | Mitigación |
|---|---|
| Datos vivos cambian (votos, feed) | Asserts comparan UI vs API en la misma ejecución; visual 100% mock |
| Imágenes externas (Wikimedia, picsum, flagcdn) lentas/inestables | En visual se sirven placeholders locales vía `page.route` |
| Animaciones (marquee, hover scale, spinners) | `animations: 'disabled'` + máscara del feed |
| Selectores frágiles sin `data-testid` | Locators centralizados en Page/Component Objects; recomendar test ids |
| Pruebas de escritura contaminan prod | `@write` opt-in + prefijo + mocks por defecto |

## 10. Recomendaciones al equipo de desarrollo
1. Agregar `data-testid` (`team-card`, `search-input`, `league-filter`, `country-filter`, `pagination-*`, `comment-form`, `comment-item`).
2. Rutas reales (`/team/:id`) para deep linking y pruebas más rápidas.
3. Validación server-side (zod/express-validator) y respuestas 400 con mensajes de negocio.
4. Endpoint `DELETE` o entorno de staging para limpiar datos de prueba.
5. Corregir los hallazgos de accesibilidad (usar `<button>`/`<a>` en las tarjetas, `aria-label` en los iconos, `htmlFor` en los labels).
