import { BaseComponent } from './BaseComponent';
import { League } from '@schemas/team.schema';

export interface TeamCardData {
  name: string;
  country: string;
  cups: number;
  participations: number;
  voteCount: number;
  league: League;
}

/** Tarjeta de un club en el grid del home. */
export class TeamCard extends BaseComponent {
  readonly name = this.root.getByRole('heading', { level: 3 });
  readonly logo = this.root.getByRole('img').first();
  readonly flag = this.root.getByRole('img').nth(1);
  readonly leagueBadge = this.root.getByText(/^(UCL|LIB)$/);
  readonly cups = this.root.getByText(/^Títulos$/i).locator('xpath=preceding-sibling::*[1]');
  readonly participations = this.root.getByText(/^Ediciones$/i).locator('xpath=following-sibling::*[1]');
  readonly votes = this.root.getByText(/^Votos$/i).locator('xpath=following-sibling::*[1]');
  readonly country = this.flag.locator('xpath=following-sibling::span[1]');

  async open(): Promise<void> {
    await this.name.click();
  }

  async read(): Promise<TeamCardData> {
    const num = async (l: typeof this.cups) => Number((await l.textContent())?.replace(/\D/g, ''));
    return {
      name: (await this.name.textContent())!.trim(),
      country: (await this.country.textContent())!.trim(),
      cups: await num(this.cups),
      participations: await num(this.participations),
      voteCount: await num(this.votes),
      league: (await this.leagueBadge.textContent())!.trim() === 'UCL' ? 'champions' : 'libertadores',
    };
  }
}
