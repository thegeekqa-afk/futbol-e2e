import { test, expect } from '@fixtures';
import { APP } from '@config/env';
import { oracle } from '@utils/oracle';

test.describe('Home', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('HOME-01 carga el home con el resumen de equipos y votos', { tag: '@smoke' }, async ({ page, homePage, apiTeams }) => {
    await expect(page).toHaveTitle(/ChampionsLeague Europa/);
    await expect(homePage.title).toHaveText(/Elite\s*Football/i);
    await expect(homePage.subtitle).toBeVisible();
    await expect(homePage.footer).toBeVisible();

    const stats = await homePage.readStats();
    expect(stats.teams).toBe(apiTeams.length);
    expect(stats.votes).toBe(oracle.totalVotes(apiTeams));
  });

  test('HOME-02 la primera página muestra 24 clubes ordenados por títulos', { tag: '@smoke' }, async ({ homePage, apiTeams }) => {
    const expected = oracle.page(oracle.filter(apiTeams), 1).map((t) => t.name);

    await expect(homePage.cards).toHaveCount(Math.min(APP.itemsPerPage, apiTeams.length));
    expect(await homePage.visibleTeamNames()).toEqual(expected);
  });

  test('HOME-03 los datos de cada tarjeta coinciden con la API', { tag: '@regression' }, async ({ homePage, apiTeams }) => {
    const expected = oracle.page(oracle.filter(apiTeams), 1).slice(0, 6);

    for (const [i, team] of expected.entries()) {
      const card = homePage.card(i);
      expect.soft(await card.read(), team.name).toEqual({
        name: team.name,
        country: team.country,
        cups: team.cups,
        participations: team.participations,
        voteCount: team.voteCount,
        league: team.league,
      });
      await expect.soft(card.logo).toHaveAttribute('src', team.logo);
      await expect.soft(card.flag).toHaveAttribute('src', new RegExp(`/${team.countryCode.toLowerCase()}\\.png$`));
    }
  });

  test('HOME-04 el gráfico muestra el top 10 de clubes por votos', { tag: '@regression' }, async ({ homePage, apiTeams }) => {
    const top = oracle.topVoted(apiTeams);
    test.skip(top.length === 0, 'Ningún equipo tiene votos: el gráfico no se renderiza');

    await expect(homePage.chart.title).toBeVisible();
    await expect(homePage.chart.bars).toHaveCount(top.length);
    expect(await homePage.chart.teamNames()).toEqual(top.map((t) => t.name));
  });

  test('HOME-05 el feed de actividad lista los últimos apoyos', { tag: '@regression' }, async ({ homePage, commentsApi }) => {
    const { body: recent } = await commentsApi.recent();
    test.skip(recent.length === 0, 'Sin actividad reciente');

    await expect(homePage.feed.label).toBeVisible();
    await expect(homePage.feed.items).toHaveCount(recent.length);
    expect(await homePage.feed.fanNames()).toEqual(recent.map((c) => c.fan_name));
  });
});
