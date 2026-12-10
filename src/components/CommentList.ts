import { BaseComponent } from './BaseComponent';

/** Listado de mensajes del muro de fans. */
export class CommentList extends BaseComponent {
  readonly items = this.root.locator('div.card-glass').filter({ has: this.page.getByRole('heading', { level: 4 }) });
  readonly authors = this.items.getByRole('heading', { level: 4 });
  readonly emptyState = this.root.getByText(/Aún no hay comentarios en el muro/i);
  readonly loading = this.root.getByText(/Cargando mensajes/i);
  readonly error = this.root.getByText(/No se pudieron cargar los comentarios/i);
  readonly retry = this.root.getByRole('button', { name: /Reintentar/i });

  item(index: number) {
    const item = this.items.nth(index);
    return {
      root: item,
      author: item.getByRole('heading', { level: 4 }),
      country: item.locator('h4 + span'),
      text: item.locator('p.italic'),
      filledStars: item.locator('i.fas.fa-star'),
    };
  }

  async authorNames(): Promise<string[]> {
    return this.authors.allTextContents();
  }
}
