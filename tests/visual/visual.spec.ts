import { test, expect } from '@fixtures';
import { devices } from '@playwright/test';
import { mockData } from '@mocks/ApiMocker';

/**
 * Regresión visual 100% determinista: API e imágenes externas mockeadas,
 * animaciones congeladas y feed en vivo enmascarado.
 * Generar/actualizar baselines: npm run test:visual:update (idealmente en CI/Linux).
 */
test.describe('Regresión visual', { tag: '@visual' }, () => {
  test.beforeEach(async ({ mock, homePage }) => {
    await mock.all();
    await mock.stubExternalImages();
    await homePage.goto();
    await homePage.freezeAnimations();
  });

  test('VIS-01 home completa', async ({ page, homePage }) => {
    await expect(homePage.chart.bars.first()).toBeVisible();
    await expect(page).toHaveScreenshot('home.png', { fullPage: true, mask: [homePage.feed.root] });
  });

  test('VIS-02 home filtrada (Libertadores + Brazil)', async ({ page, homePage }) => {
    await homePage.filters.selectLeague('libertadores');
    await homePage.filters.selectCountry('Brazil');
    await expect(page.locator('main')).toHaveScreenshot('home-filtered.png');
  });

  test('VIS-03 búsqueda sin resultados', async ({ page, homePage }) => {
    await homePage.filters.searchFor('zzz');
    await expect(homePage.cards).toHaveCount(0);
    await expect(page.locator('main')).toHaveScreenshot('home-empty-search.png');
  });

  test('VIS-04 tarjeta de club', async ({ homePage }) => {
    const card = homePage.card(0);
    await expect(card.root).toHaveScreenshot('team-card.png');
  });

  test('VIS-05 detalle de club con muro de fans', async ({ page, homePage }) => {
    const team = mockData.teams()[0];
    const detail = await homePage.openTeam(team.name);
    await expect(detail.comments.items.first()).toBeVisible();
    await expect(page).toHaveScreenshot('team-detail.png', { fullPage: true, mask: [page.locator('#fan-wall p.text-\\[10px\\]')] });
  });

  test('VIS-06 muro sin comentarios', async ({ homePage, mock }) => {
    await mock.teamComments([]);
    const team = mockData.teams().find((t) => !mockData.comments().some((c) => c.team_id === t.id))!;
    const detail = await homePage.openTeam(team.name);
    await expect(detail.comments.emptyState).toBeVisible();
    await expect(detail.fanWall).toHaveScreenshot('fan-wall-empty.png');
  });
});

// defaultBrowserType no puede usarse dentro de un describe (forzaría otro worker)
const { defaultBrowserType: _ignored, ...pixel7 } = devices['Pixel 7'];

test.describe('Regresión visual · mobile', { tag: '@visual' }, () => {
  test.use(pixel7);

  test('VIS-07 home mobile', async ({ page, mock, homePage }) => {
    await mock.all();
    await mock.stubExternalImages();
    await homePage.goto();
    await homePage.freezeAnimations();
    await expect(page).toHaveScreenshot('home-mobile.png', { mask: [homePage.feed.root] });
  });
});
