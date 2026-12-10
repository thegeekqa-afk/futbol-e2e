import * as dotenv from 'dotenv';

dotenv.config({ quiet: true });

const bool = (value: string | undefined, fallback = false): boolean =>
  value === undefined ? fallback : ['1', 'true', 'yes'].includes(value.toLowerCase());

/** Configuración centralizada de la suite (una sola fuente de verdad). */
export const env = {
  baseUrl: (process.env.BASE_URL ?? 'https://futbol1.geekqa.net').replace(/\/$/, ''),
  allowWrite: bool(process.env.ALLOW_WRITE),
  apiSlaMs: Number(process.env.API_SLA_MS ?? 2000),
  crossBrowser: bool(process.env.CROSS_BROWSER),
  isCI: bool(process.env.CI),
  /** Identificador de ejecución: permite rastrear los datos creados por la suite. */
  runId: process.env.RUN_ID ?? new Date().toISOString().replace(/\D/g, '').slice(0, 14),
} as const;

/** Reglas de negocio del frontend (App.tsx). */
export const APP = {
  itemsPerPage: 24,
  maxRecentComments: 10,
  topVotedLimit: 10,
  defaultFanCountry: 'Fan',
  qaPrefix: 'QA-AUTO',
} as const;
