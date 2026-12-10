import { test } from '@playwright/test';
import { BaseComponent } from './BaseComponent';

export interface CommentFormInput {
  name?: string;
  country?: string;
  rating?: 1 | 2 | 3 | 4 | 5;
  message?: string;
}

/** Formulario "¡Deja tu mensaje!" del muro de fans. */
export class CommentForm extends BaseComponent {
  readonly title = this.root.getByRole('heading', { name: /Deja tu mensaje/i });
  readonly name = this.root.getByPlaceholder('Ej: Juan Pérez');
  readonly country = this.root.getByPlaceholder('Ej: México');
  readonly message = this.root.getByPlaceholder('¡Vamos equipo!');
  readonly stars = this.root.locator('button[type="button"]');
  readonly submit = this.root.locator('button:not([type="button"])');

  star(n: number) {
    return this.stars.nth(n - 1);
  }

  /** Estrellas encendidas (clase de color amarillo). */
  async selectedRating(): Promise<number> {
    return this.stars.evaluateAll((els) => els.filter((e) => e.className.includes('text-yellow-500')).length);
  }

  async fill(input: CommentFormInput): Promise<void> {
    await test.step('Completar formulario de comentario', async () => {
      if (input.name !== undefined) await this.name.fill(input.name);
      if (input.country !== undefined) await this.country.fill(input.country);
      if (input.rating !== undefined) await this.star(input.rating).click();
      if (input.message !== undefined) await this.message.fill(input.message);
    });
  }

  async send(input: CommentFormInput): Promise<void> {
    await this.fill(input);
    await this.submit.click();
  }
}
