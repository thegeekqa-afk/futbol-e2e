import { BaseApi } from './BaseApi';
import { Team, TeamListSchema } from '@schemas/team.schema';

export class TeamsApi extends BaseApi {
  static readonly path = '/api/teams';

  /** GET /api/teams validando el contrato. */
  list() {
    return this.get<Team[]>(TeamsApi.path, TeamListSchema);
  }

  /** GET /api/teams sin validar (para inspeccionar headers o errores). */
  raw() {
    return this.get<unknown>(TeamsApi.path);
  }

  async all(): Promise<Team[]> {
    return (await this.list()).body;
  }

  async byName(name: string): Promise<Team> {
    const team = (await this.all()).find((t) => t.name === name);
    if (!team) throw new Error(`Equipo "${name}" no existe en /api/teams`);
    return team;
  }
}
