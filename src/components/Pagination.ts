import { Locator } from '@playwright/test';
import { BaseComponent } from './BaseComponent';

/** Paginador numérico con flechas anterior/siguiente. */
export class Pagination extends BaseComponent {
  readonly previous = this.root.locator('button:has(.fa-chevron-left)');
  readonly next = this.root.locator('button:has(.fa-chevron-right)');
  readonly pageButtons = this.root.locator('button').filter({ hasText: /^\d+$/ });
  /** La página activa se distingue solo por estilo (no hay aria-current): ver TEST_PLAN §10. */
  readonly current = this.pageButtons.and(this.root.locator('button.scale-110'));

  pageButton(n: number): Locator {
    return this.pageButtons.filter({ hasText: new RegExp(`^${n}$`) });
  }

  async goTo(n: number): Promise<void> {
    await this.pageButton(n).click();
  }

  async currentPage(): Promise<number> {
    return Number(await this.current.textContent());
  }
}
