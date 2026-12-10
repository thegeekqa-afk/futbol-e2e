import AxeBuilder from '@axe-core/playwright';
import { Page, TestInfo } from '@playwright/test';

type AxeResults = Awaited<ReturnType<AxeBuilder['analyze']>>;
export type AxeViolation = AxeResults['violations'][number];

export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/**
 * Baseline de violaciones ya reportadas (regla axe → hallazgo).
 * Las pruebas fallan solo ante violaciones NUEVAS; al corregir una, quítala de aquí.
 */
export const KNOWN_A11Y_ISSUES: Record<string, string> = {
  'button-name': 'Botones con solo ícono (estrellas, flechas de paginación) sin nombre accesible',
  'select-name': 'Selects de liga/país sin label',
  label: 'Inputs del buscador/formulario sin label asociado',
  'color-contrast': 'Textos slate-500/600 sobre fondo oscuro por debajo de 4.5:1',
};

export interface A11yReport {
  all: AxeViolation[];
  blocking: AxeViolation[];
  known: AxeViolation[];
}

/** Ejecuta axe, adjunta el reporte al test y separa violaciones conocidas de nuevas. */
export async function scanA11y(
  page: Page,
  testInfo: TestInfo,
  options: { include?: string; exclude?: string[]; impacts?: string[] } = {},
): Promise<A11yReport> {
  const impacts = options.impacts ?? ['critical', 'serious'];
  // Cast: @axe-core/playwright puede tipar contra otra versión de playwright-core.
  let builder = new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'] }).withTags(WCAG_TAGS);
  if (options.include) builder = builder.include(options.include);
  for (const sel of options.exclude ?? []) builder = builder.exclude(sel);

  const results = await builder.analyze();
  await testInfo.attach('axe-results.json', { body: JSON.stringify(results.violations, null, 2), contentType: 'application/json' });

  const relevant = results.violations.filter((v) => impacts.includes(v.impact ?? ''));
  const known = relevant.filter((v) => v.id in KNOWN_A11Y_ISSUES);
  for (const v of known) {
    testInfo.annotations.push({ type: 'known-a11y', description: `${v.id} (${v.nodes.length} nodos): ${KNOWN_A11Y_ISSUES[v.id]}` });
  }
  return { all: results.violations, blocking: relevant.filter((v) => !(v.id in KNOWN_A11Y_ISSUES)), known };
}

/** Resumen legible para el mensaje de error del assert. */
export const summarize = (violations: AxeViolation[]): string[] =>
  violations.map((v) => `[${v.impact}] ${v.id}: ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
