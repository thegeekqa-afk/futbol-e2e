import { Page, Request, Route } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { Team } from '@schemas/team.schema';
import { Comment, NewComment, RecentComment } from '@schemas/comment.schema';

const MOCKS_DIR = path.resolve(__dirname, '../../test-data/mocks');

/** Datos deterministas para pruebas visuales y de resiliencia. */
const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(path.join(MOCKS_DIR, file), 'utf8'));

export const mockData: {
  teams: () => Team[];
  comments: () => Comment[];
  recent: (teams?: Team[], comments?: Comment[]) => RecentComment[];
} = {
  teams: () => readJson<Team[]>('teams.json'),
  comments: () => readJson<Comment[]>('comments.json'),
  recent(teams = readJson<Team[]>('teams.json'), comments = readJson<Comment[]>('comments.json')) {
    return comments.map((c) => {
      const team = teams.find((t) => t.id === c.team_id)!;
      return { ...c, team_name: team.name, team_logo: team.logo };
    });
  },
};

type Responder<T> = T | { status: number; body?: unknown } | 'abort';

const isError = (r: unknown): r is { status: number; body?: unknown } =>
  typeof r === 'object' && r !== null && !Array.isArray(r) && 'status' in r;

/**
 * Facade sobre page.route para la API de la app.
 * Permite pruebas deterministas sin tocar la base de datos de producción.
 */
export class ApiMocker {
  constructor(private readonly page: Page) {}

  private async fulfill<T>(route: Route, responder: Responder<T>): Promise<void> {
    if (responder === 'abort') return route.abort('failed');
    if (isError(responder)) return route.fulfill({ status: responder.status, json: responder.body ?? { error: 'MOCK_ERROR' } });
    return route.fulfill({ status: 200, json: responder });
  }

  async teams(responder: Responder<Team[]> = mockData.teams()): Promise<void> {
    await this.page.route('**/api/teams', (route) => this.fulfill(route, responder));
  }

  async recentComments(responder: Responder<RecentComment[]> = mockData.recent()): Promise<void> {
    await this.page.route('**/api/comments/recent', (route) => this.fulfill(route, responder));
  }

  /** Comentarios por equipo. Con un arreglo, filtra por el teamId de la URL. */
  async teamComments(responder: Responder<Comment[]> = mockData.comments()): Promise<void> {
    await this.page.route(/\/api\/comments\/(?!recent)[^/]+$/, (route) => {
      if (Array.isArray(responder)) {
        const teamId = Number(route.request().url().split('/').pop());
        return this.fulfill(route, responder.filter((c) => c.team_id === teamId));
      }
      return this.fulfill(route, responder);
    });
  }

  /**
   * Intercepta POST /api/comments y devuelve los payloads capturados.
   * Por defecto responde 201 sin escribir en la BD.
   */
  async createComment(response: { status: number; body?: unknown } = { status: 201, body: { id: 999_999, status: 'success' } }) {
    const captured: NewComment[] = [];
    await this.page.route('**/api/comments', async (route, request: Request) => {
      if (request.method() !== 'POST') return route.fallback();
      captured.push(request.postDataJSON());
      await route.fulfill({ status: response.status, json: response.body ?? {} });
    });
    return captured;
  }

  /** Mockea toda la API con el set determinista. */
  async all(): Promise<void> {
    await this.teams();
    await this.recentComments();
    await this.teamComments();
  }

  /** Reemplaza imágenes externas (escudos, banderas, estadios) por un placeholder local. */
  async stubExternalImages(): Promise<void> {
    const svg = fs.readFileSync(path.join(MOCKS_DIR, 'placeholder.svg'));
    await this.page.route(/(wikimedia\.org|flagcdn\.com|picsum\.photos)/, (route) =>
      route.fulfill({ status: 200, contentType: 'image/svg+xml', body: svg }),
    );
    // Textura decorativa de fondo → transparente (evita ruido en los diffs)
    await this.page.route(/transparenttextures\.com/, (route) =>
      route.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>' }),
    );
  }
}
