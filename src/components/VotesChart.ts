import { BaseComponent } from './BaseComponent';

/** Gráfico Recharts "Favoritos de la Comunidad (Top Votos)". */
export class VotesChart extends BaseComponent {
  readonly title = this.root.getByRole('heading', { name: /Favoritos de la Comunidad/i });
  readonly bars = this.root.locator('.recharts-bar-rectangle');
  readonly xLabels = this.root.locator('.recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value');

  async teamNames(): Promise<string[]> {
    return (await this.xLabels.allTextContents()).map((t) => t.trim());
  }
}
