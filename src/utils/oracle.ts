import { APP } from '@config/env';
import { League, Team } from '@schemas/team.schema';

/**
 * Oráculo de pruebas: calcula el resultado esperado a partir de los datos de la API
 * siguiendo las reglas de negocio documentadas (no copia la implementación del front).
 */
export const oracle = {
  filter(teams: Team[], opts: { search?: string; league?: League | 'all'; country?: string } = {}): Team[] {
    const q = (opts.search ?? '').toLowerCase();
    return teams
      .filter((t) => !q || t.name.toLowerCase().includes(q) || t.country.toLowerCase().includes(q))
      .filter((t) => !opts.league || opts.league === 'all' || t.league === opts.league)
      .filter((t) => !opts.country || opts.country === 'all' || t.country === opts.country)
      .sort((a, b) => b.cups - a.cups);
  },

  page(teams: Team[], page: number): Team[] {
    return teams.slice((page - 1) * APP.itemsPerPage, page * APP.itemsPerPage);
  },

  totalPages(count: number): number {
    return Math.ceil(count / APP.itemsPerPage);
  },

  topVoted(teams: Team[]): Team[] {
    return [...teams].filter((t) => t.voteCount > 0).sort((a, b) => b.voteCount - a.voteCount).slice(0, APP.topVotedLimit);
  },

  countries(teams: Team[]): string[] {
    return [...new Set(teams.map((t) => t.country))].sort();
  },

  totalVotes(teams: Team[]): number {
    return teams.reduce((acc, t) => acc + t.voteCount, 0);
  },

  /** Un país con equipos en ambas ligas o, en su defecto, el país con más equipos. */
  busiestCountry(teams: Team[]): string {
    const counts = new Map<string, number>();
    teams.forEach((t) => counts.set(t.country, (counts.get(t.country) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  },
};
