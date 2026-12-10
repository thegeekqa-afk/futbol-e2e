import { expect, Locator } from '@playwright/test';
import { BasePage } from './BasePage';
import { TeamCard } from '@components/TeamCard';
import { FilterBar } from '@components/FilterBar';
import { Pagination } from '@components/Pagination';
import { ActivityFeed } from '@components/ActivityFeed';
import { VotesChart } from '@components/VotesChart';
import { TeamDetailPage } from './TeamDetailPage';

/** Home: header, feed en vivo, gráfico de votos, filtros, grid y paginación. */
export class HomePage extends BasePage {
  readonly title = this.page.getByRole('heading', { level: 1 });
  readonly subtitle = this.page.getByText(/Champions & Libertadores World Explorer/i);
  readonly stats = this.page.getByText(/Gigantes\s*•\s*\d+\s*Votos Totales/i);
  readonly loader = this.page.getByText(/Sincronizando con el servidor/i);
  readonly footer = this.page.getByRole('contentinfo');

  readonly feed = new ActivityFeed(this.page.locator('.animate-marquee'));
  readonly chart = new VotesChart(
    this.page.locator('div.card-glass').filter({ has: this.page.getByRole('heading', { name: /Favoritos de la Comunidad/i }) }),
  );
  readonly filters = new FilterBar(this.page.locator('div.sticky').filter({ has: this.page.getByPlaceholder(/Busca un club/i) }));
  readonly pagination = new Pagination(this.page.locator('main div:has(> button:has(.fa-chevron-left))'));

  /** Raíz de cada tarjeta: hijos directos del grid que contienen un h3. */
  readonly cards: Locator = this.page.locator('main div.grid > div').filter({ has: this.page.getByRole('heading', { level: 3 }) });

  async goto(): Promise<this> {
    await this.step('Abrir home', async () => {
      await this.page.goto('/');
      await this.waitForReady();
    });
    return this;
  }

  async waitForReady(): Promise<void> {
    await expect(this.title).toBeVisible();
    await expect(this.loader).toBeHidden({ timeout: 20_000 });
    await expect(this.filters.search).toBeVisible();
  }

  card(index: number): TeamCard {
    return new TeamCard(this.cards.nth(index));
  }

  cardByName(name: string): TeamCard {
    return new TeamCard(this.cards.filter({ has: this.page.getByRole('heading', { level: 3, name, exact: true }) }));
  }

  async visibleTeamNames(): Promise<string[]> {
    return (await this.cards.getByRole('heading', { level: 3 }).allTextContents()).map((t) => t.trim());
  }

  async readStats(): Promise<{ teams: number; votes: number }> {
    const text = (await this.stats.textContent()) ?? '';
    const [, teams, votes] = text.match(/(\d+)\s*Gigantes\s*•\s*(\d+)/i) ?? [];
    return { teams: Number(teams), votes: Number(votes) };
  }

  async openTeam(name: string): Promise<TeamDetailPage> {
    return this.step(`Abrir detalle de "${name}"`, async () => {
      await this.filters.searchFor(name);
      await this.cardByName(name).open();
      const detail = new TeamDetailPage(this.page);
      await detail.waitForReady();
      return detail;
    });
  }
}
