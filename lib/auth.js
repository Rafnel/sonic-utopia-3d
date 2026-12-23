import crypto from 'node:crypto';
import { getSql, ensureSchema } from './db.js';
import { CATALOG } from './catalog.js';

const COOKIE_NAME = 'su3d_session';
const STARTER_NAMES = ['Cheese', 'Chocola', 'Mochi', 'Pip', 'Lulu', 'Kiki', 'Pebble', 'Bubu', 'Sunny'];

function getSigningSecret() {
    if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
    const fallback = process.env.DATABASE_URL || process.env.POSTGRES_URL || 'utopia-local-secret';
    return crypto.createHash('sha256').update(`su3d:${fallback}`).digest('hex');
}

function signUserId(userId) {
    const mac = crypto.createHmac('sha256', getSigningSecret()).update(userId).digest('base64url');
    return `${userId}.${mac}`;
}

function verifyToken(token) {
    if (!token || typeof token !== 'string') return null;
    const dot = token.lastIndexOf('.');
    if (dot <= 0) return null;
    const userId = token.slice(0, dot);
    const sig = token.slice(dot + 1);
    if (!/^u3d_[a-f0-9]{20}$/.test(userId)) return null;
    const expected = crypto.createHmac('sha256', getSigningSecret()).update(userId).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    return userId;
}

function parseCookies(header) {
    const out = {};
    if (!header) return out;
    for (const part of header.split(';')) {
        const eq = part.indexOf('=');
        if (eq > 0) {
            out[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
        }
    }
    return out;
}

export function makeSessionCookie(userId, request) {
    const token = signUserId(userId);
    const isHttps =
        request?.headers?.get?.('x-forwarded-proto') === 'https' ||
        (request?.url || '').startsWith('https://') ||
        Boolean(process.env.VERCEL);
    const parts = [
        `${COOKIE_NAME}=${encodeURIComponent(token)}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        'Max-Age=31536000'
    ];
    if (isHttps) parts.push('Secure');
    return parts.join('; ');
}

export function randomChaoName() {
    return STARTER_NAMES[crypto.randomInt(STARTER_NAMES.length)];
}

export async function getOrCreateSession(request) {
    await ensureSchema();
    const sql = getSql();
    const cookies = parseCookies(request.headers.get('cookie'));
    const existingId = verifyToken(cookies[COOKIE_NAME]);

    if (existingId) {
        const rows = await sql`
            SELECT id, player_tag, rings, total_rings_earned, top_speed, created_at
            FROM utopia_users WHERE id = ${existingId} LIMIT 1
        `;
        if (rows.length > 0) {
            return { user: rows[0], isNew: false, setCookie: null };
        }
    }

    const userId = `u3d_${crypto.randomBytes(10).toString('hex')}`;
    const hex = crypto.randomBytes(4).toString('hex').toUpperCase();
    const playerTag = `UTOPIA-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;

    const created = await sql`
        INSERT INTO utopia_users (id, player_tag, rings, total_rings_earned)
        VALUES (${userId}, ${playerTag}, 30, 30)
        RETURNING id, player_tag, rings, total_rings_earned, top_speed, created_at
    `;

    // Starter hatched Chao + 1 starter Egg + 2 Garden Fruits so the 3D Garden feels alive right away!
    const chao1 = `chao_${crypto.randomBytes(8).toString('hex')}`;
    const chao2 = `chao_${crypto.randomBytes(8).toString('hex')}`;
    await sql`
        INSERT INTO utopia_chao (id, user_id, name, variant, stage, pos_x, pos_z)
        VALUES
            (${chao1}, ${userId}, 'Cheese', 'normal', 'child', -4, 6),
            (${chao2}, ${userId}, ${randomChaoName()}, 'sky', 'egg', 5, 5)
    `;
    await sql`
        INSERT INTO utopia_inventory (user_id, item_id, quantity)
        VALUES (${userId}, 'fruit_garden', 2)
        ON CONFLICT (user_id, item_id) DO UPDATE SET quantity = utopia_inventory.quantity + 2
    `;

    return {
        user: created[0],
        isNew: true,
        setCookie: makeSessionCookie(userId, request)
    };
}

export async function requireSession(request) {
    await ensureSchema();
    const sql = getSql();
    const cookies = parseCookies(request.headers.get('cookie'));
    const userId = verifyToken(cookies[COOKIE_NAME]);
    if (!userId) return null;
    const rows = await sql`
        SELECT id, player_tag, rings, total_rings_earned, top_speed, created_at
        FROM utopia_users WHERE id = ${userId} LIMIT 1
    `;
    return rows[0] || null;
}

export async function loadFullState(userId) {
    const sql = getSql();
    const [users, chaoRows, invRows] = await Promise.all([
        sql`SELECT id, player_tag, rings, total_rings_earned, top_speed, created_at FROM utopia_users WHERE id = ${userId} LIMIT 1`,
        sql`SELECT id, name, variant, stage, alignment, swim, fly, run, power, stamina, happiness, hunger, hat, pos_x, pos_z, created_at FROM utopia_chao WHERE user_id = ${userId} ORDER BY created_at ASC`,
        sql`SELECT item_id, quantity FROM utopia_inventory WHERE user_id = ${userId} AND quantity > 0 ORDER BY item_id ASC`
    ]);

    const inventory = {};
    for (const row of invRows) {
        inventory[row.item_id] = row.quantity;
    }

    return {
        user: users[0],
        chao: chaoRows,
        inventory,
        catalog: CATALOG,
        mode: 'postgres'
    };
}

export function jsonResponse(body, status = 200, setCookie = null) {
    const headers = {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
    };
    if (setCookie) headers['Set-Cookie'] = setCookie;
    return new Response(JSON.stringify(body), { status, headers });
}
