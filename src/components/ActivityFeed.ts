import { BaseComponent } from './BaseComponent';

/** Marquee "Actividad Global" con los últimos apoyos. */
export class ActivityFeed extends BaseComponent {
  readonly label = this.page.getByText('Actividad Global:');
  readonly items = this.root.locator(':scope > div');

  async fanNames(): Promise<string[]> {
    return this.items.locator('span.font-bold.text-white').allTextContents();
  }

  async teamNames(): Promise<string[]> {
    return this.items.locator('span.font-black').allTextContents();
  }
}
