import { test, expect } from '@fixtures';
import { scanA11y, summarize } from '@utils/a11y';
import { knownBug } from '@utils/knownBug';

test.describe('Accesibilidad (WCAG 2.1 AA)', { tag: '@a11y' }, () => {
  test('A11Y-01 home sin violaciones críticas/serias nuevas', async ({ page, homePage }, testInfo) => {
    await homePage.goto();
    await homePage.freezeAnimations();

    const report = await scanA11y(page, testInfo, { exclude: ['.recharts-wrapper'] });
    expect(report.blocking, summarize(report.blocking).join('\n')).toEqual([]);
  });

  test('A11Y-02 detalle y formulario sin violaciones críticas/serias nuevas', async ({ page, homePage, apiTeams }, testInfo) => {
    await homePage.goto();
    await homePage.openTeam(apiTeams[0].name);

    const report = await scanA11y(page, testInfo);
    expect(report.blocking, summarize(report.blocking).join('\n')).toEqual([]);
  });

  test('A11Y-03 estructura semántica: idioma, h1 único y landmarks', async ({ page, homePage }) => {
    await homePage.goto();

    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
    for (const img of await homePage.cards.getByRole('img').all()) {
      await expect.soft(img).toHaveAttribute('alt', /.+/);
    }
  });

  test('A11Y-04 las tarjetas de club se pueden abrir con el teclado', async ({ page, homePage }) => {
    knownBug('BUG-07', 'Las tarjetas son <div onClick>: no son enfocables ni operables con teclado');
    await homePage.goto();

    await homePage.filters.search.focus();
    // Tras buscador y 2 selects, el siguiente foco debería ser la primera tarjeta
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(homePage.cards.first()).toBeFocused({ timeout: 2_000 });
  });

  test('A11Y-05 controles con ícono tienen nombre accesible', async ({ homePage, apiTeams }) => {
    knownBug('BUG-07', 'Estrellas de calificación y flechas de paginación sin aria-label');
    await homePage.goto();
    await expect.soft(homePage.pagination.next).toHaveAccessibleName(/siguiente|next/i, { timeout: 1_000 });

    const detail = await homePage.openTeam(apiTeams[0].name);
    await expect(detail.form.star(1)).toHaveAccessibleName(/1/, { timeout: 1_000 });
  });

  test('A11Y-06 los campos del formulario tienen label asociado', async ({ page, homePage, apiTeams }) => {
    knownBug('BUG-07', 'Los <label> del formulario no usan htmlFor/id');
    await homePage.goto();
    await homePage.openTeam(apiTeams[0].name);

    await expect(page.getByLabel('Nombre', { exact: true })).toBeVisible({ timeout: 1_000 });
    await expect(page.getByLabel('Mensaje de apoyo')).toBeVisible({ timeout: 1_000 });
  });
});
