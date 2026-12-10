import { test, expect } from '@fixtures';
import { knownBug } from '@utils/knownBug';

test.describe('Resiliencia ante fallos de la API', { tag: '@regression' }, () => {
  test('RES-01 si /api/teams falla, el home usa los datos locales de respaldo', async ({ homePage, mock }) => {
    await mock.teams({ status: 500, body: { error: 'DB_ERROR' } });
    await homePage.goto();

    await expect(homePage.cards.first()).toBeVisible();
    expect((await homePage.readStats()).teams).toBeGreaterThan(0);
  });

  test('RES-02 si /api/comments/recent falla, el feed se oculta y el home sigue operativo', async ({ homePage, mock }) => {
    await mock.recentComments('abort');
    await homePage.goto();

    await expect(homePage.feed.label).toBeHidden();
    await expect(homePage.cards.first()).toBeVisible();
  });

  test('RES-03 si falla la carga de comentarios se informa el error con opción de reintentar', async ({ homePage, mock, apiTeams }) => {
    knownBug('BUG-06', 'teamService.getComments traga el error y el muro muestra "sin comentarios" en lugar del error');
    await mock.teamComments({ status: 500 });
    await homePage.goto();
    const detail = await homePage.openTeam(apiTeams[0].name);

    await expect(detail.comments.error).toBeVisible({ timeout: 3_000 });
    await expect(detail.comments.retry).toBeVisible();
  });
});
