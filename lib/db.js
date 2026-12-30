import { neon } from '@neondatabase/serverless';

let _sql = null;
let _schemaPromise = null;

export function hasDatabase() {
    return Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);
}

export function getSql() {
    if (!_sql) {
        const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
        if (!url) {
            throw new Error('DATABASE_URL is not configured');
        }
        _sql = neon(url);
    }
    return _sql;
}

async function safeDDL(fn) {
    try {
        await fn();
    } catch (err) {
        if (err && err.code === '23505') return;
        throw err;
    }
}

export async function ensureSchema() {
    if (!_schemaPromise) {
        _schemaPromise = (async () => {
            const sql = getSql();
            const check = await sql`SELECT to_regclass('public.utopia_inventory') AS ready, to_regclass('public.utopia_timetrials') AS tt_ready`;
            const hasInv = Boolean(check[0] && check[0].ready);
            const hasTT = Boolean(check[0] && check[0].tt_ready);
            if (hasInv && hasTT) return;

            if (!hasInv) {
                await safeDDL(() => sql`
                    CREATE TABLE IF NOT EXISTS utopia_users (
                        id TEXT PRIMARY KEY,
                        player_tag TEXT UNIQUE NOT NULL,
                        rings INTEGER NOT NULL DEFAULT 30 CHECK (rings >= 0),
                        total_rings_earned INTEGER NOT NULL DEFAULT 30,
                        top_speed INTEGER NOT NULL DEFAULT 0,
                        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                    )
                `);

                await safeDDL(() => sql`
                    CREATE TABLE IF NOT EXISTS utopia_chao (
                        id TEXT PRIMARY KEY,
                        user_id TEXT NOT NULL REFERENCES utopia_users(id) ON DELETE CASCADE,
                        name TEXT NOT NULL,
                        variant TEXT NOT NULL DEFAULT 'normal',
                        stage TEXT NOT NULL DEFAULT 'child',
                        alignment INTEGER NOT NULL DEFAULT 0,
                        swim INTEGER NOT NULL DEFAULT 1,
                        fly INTEGER NOT NULL DEFAULT 1,
                        run INTEGER NOT NULL DEFAULT 1,
                        power INTEGER NOT NULL DEFAULT 1,
                        stamina INTEGER NOT NULL DEFAULT 10,
                        happiness INTEGER NOT NULL DEFAULT 70,
                        hunger INTEGER NOT NULL DEFAULT 80,
                        hat TEXT,
                        pos_x REAL NOT NULL DEFAULT 0,
                        pos_z REAL NOT NULL DEFAULT 4,
                        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                    )
                `);

                await safeDDL(() => sql`
                    CREATE TABLE IF NOT EXISTS utopia_inventory (
                        user_id TEXT NOT NULL REFERENCES utopia_users(id) ON DELETE CASCADE,
                        item_id TEXT NOT NULL,
                        quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
                        PRIMARY KEY (user_id, item_id)
                    )
                `);
            }

            if (!hasTT) {
                await safeDDL(() => sql`
                    CREATE TABLE IF NOT EXISTS utopia_timetrials (
                        course_id TEXT NOT NULL,
                        user_id TEXT NOT NULL,
                        player_tag TEXT NOT NULL,
                        best_ms INTEGER NOT NULL CHECK (best_ms >= 500 AND best_ms <= 600000),
                        rank TEXT NOT NULL DEFAULT 'C',
                        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                        PRIMARY KEY (course_id, user_id)
                    )
                `);
                await safeDDL(() => sql`
                    CREATE INDEX IF NOT EXISTS idx_utopia_timetrials_course_best
                    ON utopia_timetrials (course_id, best_ms ASC)
                `);
            }
        })().catch((err) => {
            _schemaPromise = null;
            throw err;
        });
    }
    return _schemaPromise;
}
