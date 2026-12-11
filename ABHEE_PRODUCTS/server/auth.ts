import crypto from 'node:crypto';
import { promisify } from 'node:util';
import type { NextFunction, Request, Response } from 'express';
import { query, queryOne } from './db';

const scrypt = promisify(crypto.scrypt) as (pw: string, salt: Buffer, len: number, opts: crypto.ScryptOptions) => Promise<Buffer>;

export const SESSION_COOKIE = 'abhee_admin';
const SESSION_DAYS = Number(process.env.ADMIN_SESSION_DAYS || 7);
const MAX_FAILED_PER_EMAIL = 5;
const MAX_FAILED_PER_IP = 20;
const LOCK_MINUTES = 15;

export type AdminRole = 'owner' | 'staff';
export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  mustChangePassword: boolean;
}

declare module 'express-serve-static-core' {
  interface Request {
    admin?: AdminUser;
    sessionId?: string;
  }
}

// ---------------------------------------------------------------------------
// Passwords (scrypt, per-password random salt, versioned format)
// ---------------------------------------------------------------------------
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password.normalize('NFKC'), salt, 64, SCRYPT);
  return `scrypt$${SCRYPT.N}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'scrypt') return false;
  const salt = Buffer.from(parts[2], 'base64');
  const expected = Buffer.from(parts[3], 'base64');
  const key = await scrypt(password.normalize('NFKC'), salt, expected.length, { ...SCRYPT, N: Number(parts[1]) });
  return key.length === expected.length && crypto.timingSafeEqual(key, expected);
}

// Used to keep the timing of "unknown email" equal to "wrong password".
let dummyHash: Promise<string> | null = null;
function getDummyHash() {
  dummyHash ??= hashPassword(crypto.randomBytes(16).toString('hex'));
  return dummyHash;
}

export function passwordProblem(password: string, email = ''): string | null {
  if (password.length < 10) return 'Use at least 10 characters.';
  if (password.length > 200) return 'That password is too long.';
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) return 'Use both letters and numbers.';
  const lower = password.toLowerCase();
  if (email && lower.includes(email.split('@')[0].toLowerCase())) return 'Do not use your email name in the password.';
  if (['password1', 'abheeproducts', '1234567890', 'qwerty1234'].some((w) => lower.includes(w))) {
    return 'That password is too easy to guess.';
  }
  return null;
}

export function generateTempPassword(): string {
  // 12 chars, no look-alike characters, always contains letters and digits.
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const all = alphabet + digits;
  const pick = (set: string) => set[crypto.randomInt(set.length)];
  const chars = [pick(alphabet), pick(digits), ...Array.from({ length: 10 }, () => pick(all))];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

// ---------------------------------------------------------------------------
// Sessions: random token in an HttpOnly cookie, only its SHA-256 is stored.
// ---------------------------------------------------------------------------
const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

function cookieOptions(req: Request, maxAgeMs: number) {
  const secure = process.env.NODE_ENV === 'production' || req.secure;
  return { httpOnly: true, secure, sameSite: 'strict' as const, path: '/api', maxAge: maxAgeMs };
}

function readCookie(req: Request, name: string): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    if (part.slice(0, idx).trim() === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return null;
}

export function clientIp(req: Request): string {
  return (req.ip || req.socket.remoteAddress || '').slice(0, 64);
}

export async function createSession(req: Request, res: Response, adminId: string): Promise<void> {
  const token = crypto.randomBytes(32).toString('base64url');
  const maxAge = SESSION_DAYS * 24 * 60 * 60 * 1000;
  await query(
    `insert into admin_sessions (admin_id, token_hash, expires_at, user_agent, ip)
     values ($1, $2, now() + make_interval(secs => $3), $4, $5)`,
    [adminId, sha256(token), Math.floor(maxAge / 1000), String(req.headers['user-agent'] ?? '').slice(0, 300), clientIp(req)]
  );
  // Housekeeping: drop expired sessions and old login attempts now and then.
  if (crypto.randomInt(20) === 0) {
    void query(`delete from admin_sessions where expires_at < now()`).catch(() => undefined);
    void query(`delete from admin_login_attempts where created_at < now() - interval '30 days'`).catch(() => undefined);
  }
  res.cookie(SESSION_COOKIE, token, cookieOptions(req, maxAge));
}

export async function destroySession(req: Request, res: Response): Promise<void> {
  const token = readCookie(req, SESSION_COOKIE);
  if (token) await query(`delete from admin_sessions where token_hash = $1`, [sha256(token)]);
  res.clearCookie(SESSION_COOKIE, { ...cookieOptions(req, 0), maxAge: undefined });
}

async function loadSession(req: Request): Promise<{ admin: AdminUser; sessionId: string } | null> {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token || token.length > 100) return null;
  const row = await queryOne(
    `update admin_sessions s set last_seen_at = now()
       from admin_users u
      where s.token_hash = $1 and s.expires_at > now() and u.id = s.admin_id and u.is_active
      returning s.id as session_id, u.id, u.email, u.name, u.role, u.must_change_password`,
    [sha256(token)]
  );
  if (!row) return null;
  return {
    sessionId: row.session_id,
    admin: { id: row.id, email: row.email, name: row.name, role: row.role, mustChangePassword: row.must_change_password },
  };
}

/** Blocks cross-site form posts: the browser must say the request came from this site. */
export function sameOriginOnly(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin || req.headers.referer;
  if (origin) {
    try {
      const host = new URL(origin).host;
      const forwarded = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
      if (host === req.headers.host || (forwarded && host === forwarded)) return next();
    } catch {
      // fall through
    }
    res.status(403).json({ error: 'Request blocked: it did not come from this website.' });
    return;
  }
  // No Origin/Referer (e.g. curl). Cookies are SameSite=Strict, so a browser attack can't reach here.
  next();
}

export function requireAdmin(opts: { role?: AdminRole; allowPasswordChange?: boolean } = {}) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const session = await loadSession(req);
      if (!session) {
        res.status(401).json({ error: 'Please sign in again.' });
        return;
      }
      if (session.admin.mustChangePassword && !opts.allowPasswordChange) {
        res.status(403).json({ error: 'Please set a new password first.', code: 'MUST_CHANGE_PASSWORD' });
        return;
      }
      if (opts.role === 'owner' && session.admin.role !== 'owner') {
        res.status(403).json({ error: 'Only the store owner can do this.' });
        return;
      }
      req.admin = session.admin;
      req.sessionId = session.sessionId;
      res.setHeader('Cache-Control', 'no-store');
      next();
    } catch (err) {
      next(err);
    }
  };
}

// ---------------------------------------------------------------------------
// Login with throttling + first-owner bootstrap from env
// ---------------------------------------------------------------------------
export type LoginResult =
  | { ok: true; admin: AdminUser }
  | { ok: false; status: number; error: string };

async function bootstrapOwnerIfNeeded(email: string, password: string): Promise<void> {
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD ?? '';
  if (!envEmail || !envPassword) return;
  const any = await queryOne(`select 1 from admin_users limit 1`);
  if (any) return; // only ever used to create the very first account
  if (email !== envEmail) return;
  const a = crypto.createHash('sha256').update(password).digest();
  const b = crypto.createHash('sha256').update(envPassword).digest();
  if (!crypto.timingSafeEqual(a, b)) return;
  await query(
    `insert into admin_users (email, name, password_hash, role, must_change_password)
     values ($1, '', $2, 'owner', true) on conflict (email) do nothing`,
    [envEmail, await hashPassword(password)]
  );
}

export async function attemptLogin(req: Request, emailRaw: string, password: string): Promise<LoginResult> {
  const email = emailRaw.trim().toLowerCase();
  const ip = clientIp(req);
  const recent = await queryOne<{ by_email: number; by_ip: number }>(
    `select count(*) filter (where email = $1)::int as by_email, count(*) filter (where ip = $2)::int as by_ip
       from admin_login_attempts
      where not succeeded and created_at > now() - make_interval(mins => $3)`,
    [email, ip, LOCK_MINUTES]
  );
  if ((recent?.by_email ?? 0) >= MAX_FAILED_PER_EMAIL || (recent?.by_ip ?? 0) >= MAX_FAILED_PER_IP) {
    return { ok: false, status: 429, error: `Too many failed attempts. Try again in ${LOCK_MINUTES} minutes.` };
  }

  await bootstrapOwnerIfNeeded(email, password);

  const user = await queryOne(`select * from admin_users where email = $1`, [email]);
  const valid = user ? await verifyPassword(password, user.password_hash) : (await verifyPassword(password, await getDummyHash()), false);
  await query(`insert into admin_login_attempts (email, ip, succeeded) values ($1, $2, $3)`, [email, ip, Boolean(valid && user?.is_active)]);

  if (!user || !valid) return { ok: false, status: 401, error: 'Wrong email or password.' };
  if (!user.is_active) return { ok: false, status: 403, error: 'This account has been switched off. Ask the store owner.' };

  await query(`update admin_users set last_login_at = now() where id = $1`, [user.id]);
  return {
    ok: true,
    admin: { id: user.id, email: user.email, name: user.name, role: user.role, mustChangePassword: user.must_change_password },
  };
}

export async function hasAnyAdmin(): Promise<boolean> {
  return Boolean(await queryOne(`select 1 from admin_users limit 1`));
}
