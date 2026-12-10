import { test, expect } from '@fixtures';
import { CommentBuilder } from '@builders/CommentBuilder';
import { knownBug } from '@utils/knownBug';

/**
 * ⚠️ Estas pruebas ESCRIBEN en la base de datos. Solo corren con ALLOW_WRITE=true.
 * Todos los registros llevan el prefijo QA-AUTO <runId>.
 */
test.describe('API · POST /api/comments', { tag: ['@api', '@write'] }, () => {
  let teamId: number;

  test.beforeAll(async ({ request }) => {
    const res = await request.get('/api/teams');
    teamId = (await res.json())[0].id;
  });

  test('API-C04 crea un comentario válido y queda disponible en los GET', async ({ commentsApi }) => {
    const payload = CommentBuilder.forTeam(teamId).withRating(4).build();

    const { response, body } = await commentsApi.create(payload);
    expect(response.status()).toBe(201);
    expect(body).toMatchObject({ status: 'success', id: expect.any(Number) });

    const { body: list } = await commentsApi.byTeam(teamId);
    expect(list.find((c) => c.id === body.id)).toMatchObject(payload);

    const { body: recent } = await commentsApi.recent();
    expect(recent.map((c) => c.id)).toContain(body.id);
  });

  test.describe('Validaciones del servidor (deben responder 400)', { tag: '@negative' }, () => {
    const cases: Array<[string, (b: CommentBuilder) => Record<string, unknown>]> = [
      ['API-N01 rating = 0', (b) => ({ ...b.withRating(0).build() })],
      ['API-N02 rating = 6', (b) => ({ ...b.withRating(6).build() })],
      ['API-N03 fan_name vacío', (b) => ({ ...b.withName('   ').build() })],
      ['API-N04 sin comment_text', (b) => b.without('comment_text')],
      ['API-N05 comment_text de 501 caracteres', (b) => ({ ...b.withText('x'.repeat(501)).build() })],
    ];

    for (const [title, make] of cases) {
      test(title, async ({ commentsApi }) => {
        knownBug('BUG-02', 'POST /api/comments no valida el payload en el servidor');
        const { response } = await commentsApi.create(make(CommentBuilder.forTeam(teamId)));
        expect(response.status()).toBe(400);
      });
    }

    test('API-N06 team_id inexistente', async ({ commentsApi }) => {
      knownBug('BUG-02', 'Un team_id inexistente devuelve 500 (FK) en lugar de 400/404');
      const { response } = await commentsApi.create(CommentBuilder.forTeam(999_999).build());
      expect([400, 404]).toContain(response.status());
    });

    test('API-S01 los errores no exponen detalles internos de la BD', { tag: '@security' }, async ({ commentsApi }) => {
      knownBug('BUG-03', 'Las respuestas 500 incluyen error.message de MySQL');
      const { body } = await commentsApi.create(CommentBuilder.forTeam(999_999).build());
      expect(JSON.stringify(body)).not.toMatch(/foreign key|constraint|sql|ER_/i);
    });
  });
});
