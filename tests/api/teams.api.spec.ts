import { test, expect } from '@fixtures';
import { env } from '@config/env';
import { knownBug } from '@utils/knownBug';

test.describe('API · GET /api/teams', { tag: '@api' }, () => {
  test('API-T01 responde 200 con JSON que cumple el contrato', { tag: '@smoke' }, async ({ teamsApi }) => {
    const { response, body } = await teamsApi.list(); // list() valida con Zod

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');
    expect(body.length).toBeGreaterThan(0);
  });

  test('API-T02 ids únicos y ligas válidas', async ({ apiTeams }) => {
    const ids = apiTeams.map((t) => t.id);
    expect(new Set(ids).size, 'ids duplicados').toBe(ids.length);
    expect(new Set(apiTeams.map((t) => t.league))).toEqual(new Set(['champions', 'libertadores']));
  });

  test('API-T03 ordenado por títulos y luego por participaciones (desc)', async ({ apiTeams }) => {
    const sorted = [...apiTeams].sort((a, b) => b.cups - a.cups || b.participations - a.participations);
    expect(apiTeams.map((t) => t.id)).toEqual(sorted.map((t) => t.id));
  });

  test('API-T04 reglas de negocio por equipo', async ({ apiTeams }) => {
    const year = new Date().getFullYear();
    for (const t of apiTeams) {
      expect.soft(t.participations, `${t.name}: participaciones ≥ títulos`).toBeGreaterThanOrEqual(t.cups);
      expect.soft(t.founded, `${t.name}: año de fundación`).toBeGreaterThanOrEqual(1850);
      expect.soft(t.founded, `${t.name}: año de fundación`).toBeLessThanOrEqual(year);
      expect.soft(t.stadium.capacity, `${t.name}: capacidad`).toBeGreaterThan(1_000);
    }
  });

  test('API-T05 voteCount coincide con los comentarios del equipo', async ({ apiTeams, commentsApi }) => {
    const sample = [...apiTeams].sort((a, b) => b.voteCount - a.voteCount).slice(0, 3);
    sample.push(apiTeams.find((t) => t.voteCount === 0) ?? apiTeams[apiTeams.length - 1]);

    for (const team of sample) {
      const { body } = await commentsApi.byTeam(team.id);
      expect.soft(body.length, `${team.name} (id ${team.id})`).toBe(team.voteCount);
    }
  });

  test(`API-T06 tiempo de respuesta < ${env.apiSlaMs} ms`, async ({ teamsApi }) => {
    const { durationMs } = await teamsApi.list();
    test.info().annotations.push({ type: 'performance', description: `${durationMs} ms` });
    expect(durationMs).toBeLessThan(env.apiSlaMs);
  });

  test('API-S02 no expone la tecnología del servidor (X-Powered-By)', { tag: '@security' }, async ({ teamsApi }) => {
    knownBug('BUG-08', 'El header X-Powered-By: Express está expuesto');
    const { response } = await teamsApi.raw();
    expect(response.headers()['x-powered-by']).toBeUndefined();
  });
});
