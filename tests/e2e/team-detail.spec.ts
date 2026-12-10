import { test, expect } from '@fixtures';
import { Team } from '@schemas/team.schema';
import { mockData } from '@mocks/ApiMocker';
import { knownBug } from '@utils/knownBug';

test.describe('Detalle de club', () => {
  let team: Team;

  test.beforeEach(async ({ apiTeams }) => {
    team = apiTeams[0];
  });

  test('DET-01 al hacer clic en una tarjeta se ve el detalle del club', { tag: '@smoke' }, async ({ homePage }) => {
    await homePage.goto();
    const detail = await homePage.openTeam(team.name);

    await expect(detail.name).toHaveText(team.name);
    await expect(detail.leagueBadge).toHaveText(team.league === 'champions' ? 'UEFA Champions League' : 'CONMEBOL Libertadores');
    await expect(detail.cups).toHaveText(String(team.cups));
    await expect(detail.participations).toHaveText(String(team.participations));
    await expect(detail.founded).toHaveText(String(team.founded));
  });

  test('DET-01b estadio, referentes e impacto', { tag: '@regression' }, async ({ homePage }) => {
    await homePage.goto();
    const detail = await homePage.openTeam(team.name);

    await expect(detail.stadiumName).toHaveText(team.stadium.name);
    await expect(detail.stadiumCity).toHaveText(team.stadium.city);
    await expect(detail.stadiumCapacity).toHaveText(team.stadium.capacity.toLocaleString('es-CO'));
    await expect(detail.players).toHaveText(team.keyPlayers.map((p) => p.name));
    await expect(detail.impactTitle).toHaveText(team.league === 'champions' ? /Europeo/i : /Sudamericano/i);
  });

  test('DET-02 Volver regresa al home y recarga los datos', { tag: '@regression' }, async ({ page, homePage }) => {
    await homePage.goto();
    const detail = await homePage.openTeam(team.name);

    const reload = page.waitForResponse((r) => r.url().endsWith('/api/teams') && r.ok());
    await detail.back();
    await reload;

    await homePage.waitForReady();
    await expect(detail.backButton).toBeHidden();
    await expect(homePage.cards.first()).toBeVisible();
    await expect(homePage.filters.search).toHaveValue(team.name); // el estado de búsqueda se conserva
  });

  test('DET-03 "Votar por este club" lleva al muro de fans', { tag: '@regression' }, async ({ homePage }) => {
    await homePage.goto();
    const detail = await homePage.openTeam(team.name);

    const top = async () => (await detail.fanWall.boundingBox())!.y;
    const before = await top();
    await detail.voteButton.click();

    // scroll suave: el muro debe quedar arriba del viewport
    await expect.poll(top).toBeLessThan(Math.min(before, 150));
    await expect(detail.fanWall).toBeInViewport();
    await expect(detail.fanWallTitle).toHaveText(`Muro de Fans: ${team.name}`);
  });

  test('DET-04 un comentario muy largo no rompe el layout (sin scroll horizontal)', { tag: '@regression' }, async ({ homePage, mock }) => {
    knownBug('BUG-05', 'Textos largos sin espacios desbordan el muro de fans (falta break-words)');
    const [comment] = mockData.comments();
    await mock.teamComments([{ ...comment, team_id: team.id, comment_text: 'a'.repeat(600) }]);

    await homePage.goto();
    const detail = await homePage.openTeam(team.name);
    await expect(detail.comments.items).toHaveCount(1);

    expect(await detail.horizontalOverflow()).toBeLessThanOrEqual(0);
  });
});
