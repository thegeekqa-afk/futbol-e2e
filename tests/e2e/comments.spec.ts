import { test, expect } from '@fixtures';
import { APP, env } from '@config/env';
import { Team } from '@schemas/team.schema';
import { TeamDetailPage } from '@pages/TeamDetailPage';

test.describe('Muro de fans', () => {
  let team: Team;
  let detail: TeamDetailPage;

  test.beforeEach(async ({ homePage, apiTeams }) => {
    team = [...apiTeams].sort((a, b) => b.voteCount - a.voteCount)[0];
    await homePage.goto();
    detail = await homePage.openTeam(team.name);
  });

  test('CMT-01 el muro lista los comentarios del club, del más reciente al más antiguo', { tag: '@regression' }, async ({ commentsApi }) => {
    const { body } = await commentsApi.byTeam(team.id);
    test.skip(body.length === 0, 'El club no tiene comentarios');

    await expect(detail.comments.items).toHaveCount(body.length);
    const first = detail.comments.item(0);
    await expect(first.author).toHaveText(body[0].fan_name);
    await expect(first.country).toHaveText(body[0].fan_country ?? '');
    await expect(first.text).toHaveText(`"${body[0].comment_text}"`);
    await expect(first.filledStars).toHaveCount(Math.max(0, Math.min(5, body[0].rating)));
  });

  test.describe('Formulario (POST interceptado, no escribe en la BD)', () => {
    test('CMT-03 envío válido: payload correcto, formulario reseteado y muro recargado', { tag: '@smoke' }, async ({ page, mock }) => {
      const sent = await mock.createComment();
      const refetch = page.waitForRequest((r) => r.url().endsWith(`/api/comments/${team.id}`));

      await detail.form.send({ name: 'Laura QA', country: 'Colombia', rating: 3, message: '¡Vamos!' });

      await expect.poll(() => sent.length).toBe(1);
      expect(sent[0]).toEqual({ team_id: team.id, fan_name: 'Laura QA', fan_country: 'Colombia', rating: 3, comment_text: '¡Vamos!' });
      await refetch;
      await expect(detail.form.name).toHaveValue('');
      await expect(detail.form.country).toHaveValue('');
      await expect(detail.form.message).toHaveValue('');
      expect(await detail.form.selectedRating()).toBe(5);
    });

    test('CMT-04 si el país queda vacío se envía "Fan"', { tag: '@regression' }, async ({ mock }) => {
      const sent = await mock.createComment();
      await detail.form.send({ name: 'Sin País', message: 'Hola' });

      await expect.poll(() => sent[0]?.fan_country).toBe(APP.defaultFanCountry);
    });

    for (const rating of [1, 5] as const) {
      test(`CMT-05 calificación ${rating} se refleja en la UI y en el payload`, { tag: '@regression' }, async ({ mock }) => {
        const sent = await mock.createComment();
        await detail.form.star(rating).click();
        expect(await detail.form.selectedRating()).toBe(rating);

        await detail.form.send({ name: 'Rating QA', message: `Rating ${rating}` });
        await expect.poll(() => sent[0]?.rating).toBe(rating);
      });
    }

    const invalid = [
      { caso: 'nombre vacío', input: { message: 'Hola' } },
      { caso: 'mensaje vacío', input: { name: 'Juan' } },
      { caso: 'solo espacios', input: { name: '   ', message: '   ' } },
    ];
    for (const { caso, input } of invalid) {
      test(`CMT-06 no se envía con ${caso}`, { tag: '@regression' }, async ({ page, mock }) => {
        const sent = await mock.createComment();
        await detail.form.send(input);
        await page.waitForTimeout(500); // ventana para un posible POST indebido
        expect(sent).toHaveLength(0);
      });
    }

    test('CMT-07 si el servidor falla se muestra una alerta y se conservan los datos', { tag: '@regression' }, async ({ page, mock }) => {
      await mock.createComment({ status: 500, body: { error: 'DB_ERROR' } });
      const alerts: string[] = [];
      page.on('dialog', (d) => {
        alerts.push(d.message());
        void d.dismiss();
      });

      await detail.form.send({ name: 'Error QA', message: 'Esto falla' });

      await expect.poll(() => alerts).toEqual([expect.stringMatching(/Error al enviar el comentario/i)]);
      await expect(detail.form.name).toHaveValue('Error QA');
      await expect(detail.form.submit).toBeEnabled();
    });
  });

  test('CMT-08 envío real: el comentario aparece en el muro', { tag: ['@write', '@regression'] }, async () => {
    const name = `${APP.qaPrefix} ${env.runId}`;
    await detail.form.send({ name, country: 'Colombia', rating: 4, message: 'Prueba E2E automatizada' });

    await expect(detail.comments.item(0).author).toHaveText(name);
  });
});

test('CMT-02 estado vacío cuando el club no tiene comentarios', { tag: '@regression' }, async ({ homePage, mock, apiTeams }) => {
  await mock.teamComments([]);
  await homePage.goto();
  const detail = await homePage.openTeam(apiTeams[0].name);

  await expect(detail.comments.emptyState).toBeVisible();
  await expect(detail.comments.items).toHaveCount(0);
});
