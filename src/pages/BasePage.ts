import { Page, test } from '@playwright/test';

export abstract class BasePage {
  constructor(readonly page: Page) {}

  /** Espera a que la vista esté lista para interactuar. */
  abstract waitForReady(): Promise<void>;

  /** Ancho desbordado: >0 indica scroll horizontal no deseado. */
  async horizontalOverflow(): Promise<number> {
    return this.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  }

  /** Detiene animaciones/transiciones (útil para visual y a11y estables). */
  async freezeAnimations(): Promise<void> {
    await this.page.addStyleTag({
      content: `*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }`,
    });
  }

  protected step<T>(title: string, body: () => Promise<T>): Promise<T> {
    return test.step(title, body);
  }
}
