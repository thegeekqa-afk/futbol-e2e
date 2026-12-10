import { expect, Locator } from '@playwright/test';
import { BasePage } from './BasePage';
import { CommentForm } from '@components/CommentForm';
import { CommentList } from '@components/CommentList';

/** Vista de detalle de un club + muro de fans (#fan-wall). */
export class TeamDetailPage extends BasePage {
  readonly backButton = this.page.getByRole('button', { name: /Volver/i });
  readonly voteButton = this.page.getByRole('button', { name: /Votar por este club/i });
  readonly name = this.page.getByRole('heading', { level: 1 });
  readonly leagueBadge = this.page.getByText(/^(UEFA Champions League|CONMEBOL Libertadores)$/);
  readonly cups = this.statValue(/^(Champions|Libertadores)$/);
  readonly participations = this.statValue(/^Ediciones$/);
  readonly founded = this.statValue(/^Fundación$/);

  readonly stadiumName = this.row(/^Nombre$/);
  readonly stadiumCity = this.row(/^Ciudad$/);
  readonly stadiumCapacity = this.row(/^Capacidad$/);

  readonly playersSection = this.page.locator('div.card-glass').filter({ has: this.page.getByRole('heading', { name: /Referentes/i }) });
  readonly players = this.playersSection.locator('p.font-black');
  readonly trophiesSection = this.page.locator('div.card-glass').filter({ has: this.page.getByRole('heading', { name: /Vitrina de Trofeos/i }) });
  readonly impactTitle = this.page.getByRole('heading', { name: /^Impacto (Europeo|Sudamericano)$/i });

  readonly fanWall = this.page.locator('#fan-wall');
  readonly fanWallTitle = this.fanWall.getByRole('heading', { level: 2 });
  readonly form = new CommentForm(this.fanWall.locator('form'));
  readonly comments = new CommentList(this.fanWall.locator('div.lg\\:col-span-8'));

  async waitForReady(): Promise<void> {
    await expect(this.backButton).toBeVisible();
    await expect(this.name).toBeVisible();
    await expect(this.comments.loading).toBeHidden({ timeout: 15_000 });
  }

  async back(): Promise<void> {
    await this.step('Volver al home', () => this.backButton.click());
  }

  private statValue(label: RegExp): Locator {
    return this.page.locator('div').filter({ hasText: label }).filter({ hasNotText: /\d/ }).last().locator('xpath=preceding-sibling::div[1]');
  }

  private row(label: RegExp): Locator {
    return this.page.locator('span').filter({ hasText: label }).locator('xpath=following-sibling::span[1]');
  }
}
