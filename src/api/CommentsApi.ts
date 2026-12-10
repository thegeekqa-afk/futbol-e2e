import { BaseApi } from './BaseApi';
import {
  Comment,
  CommentListSchema,
  CreateCommentResponseSchema,
  NewComment,
  RecentComment,
  RecentCommentListSchema,
} from '@schemas/comment.schema';

export class CommentsApi extends BaseApi {
  static readonly path = '/api/comments';

  recent() {
    return this.get<RecentComment[]>(`${CommentsApi.path}/recent`, RecentCommentListSchema);
  }

  byTeam(teamId: number | string) {
    return this.get<Comment[]>(`${CommentsApi.path}/${encodeURIComponent(String(teamId))}`, CommentListSchema);
  }

  /** Crea un comentario. Solo debe usarse en pruebas @write. */
  create(comment: Partial<NewComment> | Record<string, unknown>) {
    return this.post<{ id: number; status: 'success' }>(CommentsApi.path, comment, CreateCommentResponseSchema);
  }
}
