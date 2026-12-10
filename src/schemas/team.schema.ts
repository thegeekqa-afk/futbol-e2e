import { z } from 'zod';

const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'color hex #RRGGBB');

export const PlayerSchema = z.object({
  name: z.string().min(1),
  position: z.string().min(1),
  nationality: z.string().min(1),
});

export const StadiumSchema = z.object({
  name: z.string().min(1),
  capacity: z.number().int().positive(),
  city: z.string().min(1),
  imageUrl: z.string().url(),
});

export const LeagueSchema = z.enum(['champions', 'libertadores']);

export const TeamSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  country: z.string().min(1),
  countryCode: z.string().regex(/^[A-Z]{2}$/, 'ISO 3166-1 alpha-2'),
  cups: z.number().int().nonnegative(),
  participations: z.number().int().nonnegative(),
  founded: z.number().int(),
  logo: z.string().url(),
  league: LeagueSchema,
  otherTrophies: z.array(z.unknown()),
  voteCount: z.number().int().nonnegative(),
  stadium: StadiumSchema,
  description: z.string().nullable(),
  colors: z.object({ primary: hexColor, secondary: hexColor }),
  keyPlayers: z.array(PlayerSchema).min(1),
});

export const TeamListSchema = z.array(TeamSchema);

export type Team = z.infer<typeof TeamSchema>;
export type League = z.infer<typeof LeagueSchema>;
