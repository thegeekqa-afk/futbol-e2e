import { test, expect } from '@fixtures';
import { oracle } from '@utils/oracle';

test.describe('Paginación', () => {
  test.beforeEach(async ({ homePage, apiTeams }) => {
    test.skip(oracle.totalPages(apiTeams.length) < 2, 'Se necesitan más de 24 equipos para paginar');
    await homePage.goto();
  });

  test('PAG-01 número de páginas y estado de las flechas', { tag: '@regression' }, async ({ homePage, apiTeams }) => {
    const pages = oracle.totalPages(apiTeams.length);
    const { pagination } = homePage;

    await expect(pagination.pageButtons).toHaveCount(Math.min(pages, 8));
    expect(await pagination.currentPage()).toBe(1);
    await expect(pagination.previous).toBeDisabled();
    await expect(pagination.next).toBeEnabled();

    await pagination.goTo(pages);
    expect(await pagination.currentPage()).toBe(pages);
    await expect(pagination.next).toBeDisabled();
    await expect(pagination.previous).toBeEnabled();
  });

  test('PAG-02 navegar con números y flechas cambia los clubes mostrados', { tag: '@smoke' }, async ({ homePage, apiTeams }) => {
    const sorted = oracle.filter(apiTeams);
    const { pagination } = homePage;

    await pagination.next.click();
    expect(await pagination.currentPage()).toBe(2);
    expect(await homePage.visibleTeamNames()).toEqual(oracle.page(sorted, 2).map((t) => t.name));

    await pagination.previous.click();
    expect(await homePage.visibleTeamNames()).toEqual(oracle.page(sorted, 1).map((t) => t.name));

    await pagination.goTo(2);
    await expect(homePage.cards).toHaveCount(oracle.page(sorted, 2).length);
  });

  test('PAG-03 aplicar un filtro regresa a la página 1', { tag: '@regression' }, async ({ homePage, apiTeams }) => {
    await homePage.pagination.goTo(2);
    await homePage.filters.selectLeague('champions');

    const expected = oracle.filter(apiTeams, { league: 'champions' });
    expect(await homePage.visibleTeamNames()).toEqual(oracle.page(expected, 1).map((t) => t.name));
    if (oracle.totalPages(expected.length) > 1) {
      expect(await homePage.pagination.currentPage()).toBe(1);
    } else {
      await expect(homePage.pagination.next).toBeHidden();
    }
  });
});
