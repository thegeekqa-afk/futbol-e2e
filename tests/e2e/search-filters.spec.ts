import { test, expect } from '@fixtures';
import { oracle } from '@utils/oracle';
import { knownBug } from '@utils/knownBug';

test.describe('Búsqueda y filtros', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('SRCH-01 buscar por nombre de club (sin distinguir mayúsculas)', { tag: '@smoke' }, async ({ homePage, apiTeams }) => {
    const target = apiTeams[0];
    const term = target.name.slice(0, 5).toUpperCase();

    await homePage.filters.searchFor(term);

    const expected = oracle.page(oracle.filter(apiTeams, { search: term }), 1).map((t) => t.name);
    await expect(homePage.cards).toHaveCount(expected.length);
    expect(await homePage.visibleTeamNames()).toEqual(expected);
    expect(expected).toContain(target.name);
  });

  test('SRCH-02 buscar por país', { tag: '@regression' }, async ({ homePage, apiTeams }) => {
    const country = oracle.busiestCountry(apiTeams);
    await homePage.filters.searchFor(country.toLowerCase());

    const expected = oracle.filter(apiTeams, { search: country });
    await expect(homePage.cards).toHaveCount(Math.min(expected.length, 24));
    for (const card of await homePage.cards.all()) {
      await expect(card).toContainText(country, { ignoreCase: true });
    }
  });

  test('SRCH-03 búsqueda sin resultados vacía el grid y oculta la paginación', { tag: '@regression' }, async ({ homePage }) => {
    await homePage.filters.searchFor('zzz-club-inexistente');

    await expect(homePage.cards).toHaveCount(0);
    await expect(homePage.pagination.next).toBeHidden();
  });

  test('SRCH-04 buscar por jugador (lo promete el placeholder)', { tag: '@regression' }, async ({ homePage, apiTeams }) => {
    knownBug('BUG-04', 'El buscador dice "club, jugador o país" pero no busca por jugador');
    const team = apiTeams.find((t) => t.keyPlayers.some((p) => p.position !== 'STAFF'))!;
    const player = team.keyPlayers.find((p) => p.position !== 'STAFF')!;

    await homePage.filters.searchFor(player.name);

    await expect(homePage.cardByName(team.name).root).toBeVisible({ timeout: 3_000 });
  });

  for (const league of ['champions', 'libertadores'] as const) {
    test(`FILT-01 filtrar por liga: ${league}`, { tag: '@regression' }, async ({ homePage, apiTeams }) => {
      await homePage.filters.selectLeague(league);

      const expected = oracle.filter(apiTeams, { league });
      await expect(homePage.cards).toHaveCount(Math.min(expected.length, 24));
      expect(await homePage.visibleTeamNames()).toEqual(oracle.page(expected, 1).map((t) => t.name));
      await expect(homePage.cards.getByText(league === 'champions' ? 'LIB' : 'UCL', { exact: true })).toHaveCount(0);
    });
  }

  test('FILT-02 el filtro de país lista los países de la API y filtra', { tag: '@regression' }, async ({ homePage, apiTeams }) => {
    expect(await homePage.filters.countryOptions()).toEqual(['all', ...oracle.countries(apiTeams)]);

    const country = oracle.busiestCountry(apiTeams);
    await homePage.filters.selectCountry(country);

    const expected = oracle.filter(apiTeams, { country });
    expect(await homePage.visibleTeamNames()).toEqual(oracle.page(expected, 1).map((t) => t.name));
  });

  test('FILT-03 búsqueda + liga + país combinados', { tag: '@regression' }, async ({ homePage, apiTeams }) => {
    const sample = apiTeams.find((t) => t.league === 'libertadores') ?? apiTeams[0];
    const criteria = { league: sample.league, country: sample.country, search: sample.name.slice(0, 3) };

    await homePage.filters.selectLeague(criteria.league);
    await homePage.filters.selectCountry(criteria.country);
    await homePage.filters.searchFor(criteria.search);

    const expected = oracle.filter(apiTeams, criteria).map((t) => t.name);
    expect(await homePage.visibleTeamNames()).toEqual(expected.slice(0, 24));
    expect(expected).toContain(sample.name);

    await homePage.filters.clearSearch();
    await homePage.filters.selectLeague('all');
    await homePage.filters.selectCountry('all');
    await expect(homePage.cards).toHaveCount(Math.min(apiTeams.length, 24));
  });
});
