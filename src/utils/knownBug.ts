import { test } from '@playwright/test';

/**
 * Marca un test como bug conocido: se espera que falle mientras el bug exista.
 * Si el bug se corrige, Playwright lo reporta como "passed unexpectedly" para quitar la marca.
 */
export function knownBug(id: string, description: string): void {
  test.info().annotations.push({ type: 'issue', description: `${id}: ${description}` });
  test.fail(true, `${id}: ${description}`);
}
