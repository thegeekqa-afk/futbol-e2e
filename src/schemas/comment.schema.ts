import { z } from 'zod';

export const CommentSchema = z.object({
  id: z.number().int().positive(),
  team_id: z.number().int().positive(),
  fan_name: z.string(),
  fan_country: z.string().nullable(),
  rating: z.number().int(),
  comment_text: z.string(),
  created_at: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'fecha ISO válida'),
});

export const RecentCommentSchema = CommentSchema.extend({
  team_name: z.string().min(1),
  team_logo: z.string().url(),
});

export const CommentListSchema = z.array(CommentSchema);
export const RecentCommentListSchema = z.array(RecentCommentSchema);

export const CreateCommentResponseSchema = z.object({
  id: z.number().int().positive(),
  status: z.literal('success'),
});

/** Payload que el frontend envía en POST /api/comments. */
export const NewCommentSchema = z.object({
  team_id: z.number().int().positive(),
  fan_name: z.string(),
  fan_country: z.string(),
  rating: z.number().int(),
  comment_text: z.string(),
});

export type Comment = z.infer<typeof CommentSchema>;
export type RecentComment = z.infer<typeof RecentCommentSchema>;
export type NewComment = z.infer<typeof NewCommentSchema>;
