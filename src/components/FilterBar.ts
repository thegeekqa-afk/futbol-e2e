import { test } from '@playwright/test';
import { BaseComponent } from './BaseComponent';

export type LeagueFilter = 'all' | 'champions' | 'libertadores';

/** Buscador + selects de liga y país (barra sticky del home). */
export class FilterBar extends BaseComponent {
  readonly search = this.root.getByPlaceholder(/Busca un club/i);
  readonly league = this.root.locator('select').filter({ has: this.page.locator('option[value="champions"]') });
  readonly country = this.root.locator('select').filter({ hasText: /Todos Países/ });

  async searchFor(term: string): Promise<void> {
    await test.step(`Buscar "${term}"`, () => this.search.fill(term));
  }

  async clearSearch(): Promise<void> {
    await this.search.clear();
  }

  async selectLeague(value: LeagueFilter): Promise<void> {
    await test.step(`Filtrar liga = ${value}`, () => this.league.selectOption(value));
  }

  async selectCountry(value: string): Promise<void> {
    await test.step(`Filtrar país = ${value}`, () => this.country.selectOption(value));
  }

  async countryOptions(): Promise<string[]> {
    return this.country.locator('option').evaluateAll((opts) => opts.map((o) => (o as HTMLOptionElement).value));
  }
}
