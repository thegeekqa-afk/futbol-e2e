import { APIRequestContext, APIResponse, test } from '@playwright/test';
import { ZodType } from 'zod';

export interface TimedResponse<T> {
  response: APIResponse;
  body: T;
  durationMs: number;
}

/**
 * Cliente base (Template Method): centraliza el envío, la medición de tiempos
 * y el parseo/validación de JSON. Los clientes concretos solo declaran endpoints.
 */
export abstract class BaseApi {
  constructor(protected readonly request: APIRequestContext) {}

  protected async get<T>(path: string, schema?: ZodType<T>): Promise<TimedResponse<T>> {
    return this.send<T>('GET', path, undefined, schema);
  }

  protected async post<T>(path: string, data: unknown, schema?: ZodType<T>): Promise<TimedResponse<T>> {
    return this.send<T>('POST', path, data, schema);
  }

  private async send<T>(method: 'GET' | 'POST', path: string, data?: unknown, schema?: ZodType<T>): Promise<TimedResponse<T>> {
    return test.step(`${method} ${path}`, async () => {
      const started = performance.now();
      const response = method === 'GET' ? await this.request.get(path) : await this.request.post(path, { data });
      const durationMs = Math.round(performance.now() - started);
      const text = await response.text();
      let body: unknown = text;
      try {
        body = text ? JSON.parse(text) : undefined;
      } catch {
        /* cuerpo no JSON: se devuelve como texto */
      }
      // Valida el contrato solo en respuestas exitosas; los negativos se validan en el test.
      const parsed = schema && response.ok() ? schema.parse(body) : (body as T);
      return { response, body: parsed, durationMs };
    });
  }
}
