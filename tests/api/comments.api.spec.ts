import { test, expect } from '@fixtures';
import { APP } from '@config/env';

const isDesc = (dates: string[]) => dates.every((d, i) => i === 0 || Date.parse(dates[i - 1]) >= Date.parse(d));

test.describe('API · GET /api/comments', { tag: '@api' }, () => {
  test('API-C01 /recent devuelve los últimos comentarios con datos del equipo', { tag: '@smoke' }, async ({ commentsApi, apiTeams }) => {
    const { response, body } = await commentsApi.recent();

    expect(response.status()).toBe(200);
    expect(body.length).toBeLessThanOrEqual(APP.maxRecentComments);
    expect(isDesc(body.map((c) => c.created_at)), 'orden por created_at desc').toBe(true);

    for (const c of body) {
      const team = apiTeams.find((t) => t.id === c.team_id);
      expect.soft(team, `team_id ${c.team_id} existe`).toBeDefined();
      expect.soft(c.team_name).toBe(team?.name);
      expect.soft(c.team_logo).toBe(team?.logo);
    }
  });

  test('API-C02 /:teamId devuelve solo comentarios del equipo, ordenados desc', async ({ commentsApi, apiTeams }) => {
    const team = [...apiTeams].sort((a, b) => b.voteCount - a.voteCount)[0];
    const { response, body } = await commentsApi.byTeam(team.id);

    expect(response.status()).toBe(200);
    expect(body.every((c) => c.team_id === team.id)).toBe(true);
    expect(isDesc(body.map((c) => c.created_at))).toBe(true);
  });

  for (const [caso, teamId] of [
    ['inexistente', 999_999],
    ['no numérico', 'abc'],
  ] as const) {
    test(`API-C03 equipo ${caso} → 200 y lista vacía`, async ({ commentsApi }) => {
      const { response, body } = await commentsApi.byTeam(teamId);
      expect(response.status()).toBe(200);
      expect(body).toEqual([]);
    });
  }
});
