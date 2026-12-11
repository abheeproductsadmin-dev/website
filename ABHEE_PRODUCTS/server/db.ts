import pg from 'pg';

/**
 * Postgres access. On Vercel use Supabase's "Transaction pooler" connection string
 * (port 6543) so short-lived serverless functions don't exhaust database connections.
 */

// Return numeric money columns and bigint counts as JS numbers instead of strings.
pg.types.setTypeParser(1700, (v) => parseFloat(v));
pg.types.setTypeParser(20, (v) => parseInt(v, 10));

let pool: pg.Pool | null = null;

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function needsSsl(url: string): boolean {
  if (/sslmode=disable/.test(url)) return false;
  try {
    const host = new URL(url).hostname;
    return !['localhost', '127.0.0.1', '::1'].includes(host) && !host.endsWith('.local');
  } catch {
    return true;
  }
}

function stripSslMode(url: string): string {
  try {
    const u = new URL(url);
    u.searchParams.delete('sslmode');
    return u.toString();
  } catch {
    return url;
  }
}

export function getPool(): pg.Pool {
  if (!isDbConfigured()) throw new DbNotConfiguredError();
  if (!pool) {
    const url = process.env.DATABASE_URL!.trim();
    const ssl = needsSsl(url);
    pool = new pg.Pool({
      // sslmode in the URL would override the ssl option below (and newer pg treats
      // "require" as full certificate verification), so it is removed and handled here.
      connectionString: ssl ? stripSslMode(url) : url,
      // Supabase's pooler certificate is not in Node's default CA bundle.
      ssl: ssl ? { rejectUnauthorized: false } : undefined,
      max: Number(process.env.DATABASE_POOL_MAX || (process.env.VERCEL ? 3 : 10)),
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 8_000,
    });
    pool.on('error', (err) => console.error('Postgres pool error:', err));
  }
  return pool;
}

export class DbNotConfiguredError extends Error {
  constructor() {
    super('The database is not connected yet. Set DATABASE_URL in your environment variables.');
  }
}

/** Raised by our SQL functions with a message that is safe to show to the user. */
export function userFacingDbMessage(err: unknown): string | null {
  const e = err as { code?: string; message?: string };
  if (e && (e.code === 'P0001' || e.code === 'P0002') && e.message) return e.message;
  return null;
}

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const res = await getPool().query<T>(text, params);
  return res.rows;
}

export async function queryOne<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

export async function transaction<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('begin');
    const result = await fn(client);
    await client.query('commit');
    return result;
  } catch (err) {
    await client.query('rollback').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
