import { ServiceUnavailableError } from '../errors/AppError';
import type { Env } from '../types/env';

export function requireD1(env: Env): D1Database {
  if (!env.DB) {
    throw new ServiceUnavailableError(
      'D1_NOT_CONFIGURED',
      'Cloudflare D1 database binding (DB) is not configured for this Worker environment.'
    );
  }
  return env.DB;
}

export async function queryAll<T>(
  db: D1Database,
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const statement = db.prepare(sql);
  const bound = params.length > 0 ? statement.bind(...params) : statement;
  const result = await bound.all<T>();
  return result.results ?? [];
}

export async function queryFirst<T>(
  db: D1Database,
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const statement = db.prepare(sql);
  const bound = params.length > 0 ? statement.bind(...params) : statement;
  const row = await bound.first<T>();
  return row ?? null;
}

export async function executeStatement(
  db: D1Database,
  sql: string,
  params: unknown[] = []
): Promise<D1Result> {
  const statement = db.prepare(sql);
  const bound = params.length > 0 ? statement.bind(...params) : statement;
  return bound.run();
}
