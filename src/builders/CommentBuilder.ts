import { APP, env } from '@config/env';
import { NewComment } from '@schemas/comment.schema';

/**
 * Builder de comentarios de prueba. Todo dato creado lleva el prefijo QA-AUTO + runId
 * para poder rastrearlo (y limpiarlo) en producción.
 */
export class CommentBuilder {
  private static seq = 0;
  private data: NewComment;

  private constructor(teamId: number) {
    CommentBuilder.seq += 1;
    this.data = {
      team_id: teamId,
      fan_name: `${APP.qaPrefix} ${env.runId}-${CommentBuilder.seq}`,
      fan_country: 'Colombia',
      rating: 5,
      comment_text: `Mensaje automatizado ${env.runId}-${CommentBuilder.seq}`,
    };
  }

  static forTeam(teamId: number): CommentBuilder {
    return new CommentBuilder(teamId);
  }

  withName(name: string) { this.data.fan_name = name; return this; }
  withCountry(country: string) { this.data.fan_country = country; return this; }
  withRating(rating: number) { this.data.rating = rating; return this; }
  withText(text: string) { this.data.comment_text = text; return this; }

  /** Permite romper el contrato a propósito (pruebas negativas). */
  without(field: keyof NewComment): Record<string, unknown> {
    const { [field]: _omit, ...rest } = this.data;
    return rest;
  }

  build(): NewComment {
    return { ...this.data };
  }
}
