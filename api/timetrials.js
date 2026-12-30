import { metric } from '@vercel/functions';
import { getSql, hasDatabase, ensureSchema } from '../lib/db.js';
import { requireSession, jsonResponse } from '../lib/auth.js';

const VALID_COURSES = {
    gh_speedway:    { s: 14000, a: 20000, b: 28000 },
    lava_magma_run: { s: 18000, a: 25000, b: 34000 },
    snow_slalom:    { s: 17000, a: 24000, b: 33000 },
    jungle_dash:    { s: 16000, a: 22000, b: 30000 }
};

function computeRank(courseId, timeMs) {
    const t = VALID_COURSES[courseId];
    if (!t) return 'C';
    if (timeMs <= t.s) return 'S';
    if (timeMs <= t.a) return 'A';
    if (timeMs <= t.b) return 'B';
    return 'C';
}

export async function GET(request) {
    const startedAt = performance.now();
    try {
        if (!hasDatabase()) {
            return jsonResponse({ mode: 'local', leaderboards: {} }, 200);
        }
        await ensureSchema();
        const sql = getSql();
        const url = new URL(request.url);
        const courseId = url.searchParams.get('courseId');

        const leaderboards = {};
        if (courseId && VALID_COURSES[courseId]) {
            const rows = await sql`
                SELECT player_tag, best_ms, rank, updated_at
                FROM utopia_timetrials
                WHERE course_id = ${courseId}
                ORDER BY best_ms ASC
                LIMIT 10
            `;
            leaderboards[courseId] = rows;
        } else {
            for (const cid of Object.keys(VALID_COURSES)) {
                const rows = await sql`
                    SELECT player_tag, best_ms, rank, updated_at
                    FROM utopia_timetrials
                    WHERE course_id = ${cid}
                    ORDER BY best_ms ASC
                    LIMIT 10
                `;
                leaderboards[cid] = rows;
            }
        }
        metric('utopia.timetrial.fetch', 1, { outcome: 'success' });
        return jsonResponse({ mode: 'online', leaderboards }, 200);
    } catch (err) {
        console.error('GET /api/timetrials error:', err);
        metric('utopia.timetrial.fetch', 1, { outcome: 'error' });
        return jsonResponse({ error: 'Failed to load leaderboards' }, 500);
    } finally {
        metric('utopia.timetrial.fetch_ms', performance.now() - startedAt);
    }
}

export async function POST(request) {
    const startedAt = performance.now();
    try {
        if (!hasDatabase()) {
            return jsonResponse({ mode: 'local', saved: false }, 200);
        }
        await ensureSchema();
        const user = await requireSession(request);
        if (!user) return jsonResponse({ error: 'Unauthorized' }, 401);

        const body = await request.json().catch(() => ({}));
        const courseId = String(body.courseId || '');
        const timeMs = Math.floor(Number(body.timeMs) || 0);
        if (!VALID_COURSES[courseId] || timeMs < 1500 || timeMs > 600000) {
            return jsonResponse({ error: 'Invalid course or time' }, 400);
        }

        const rank = computeRank(courseId, timeMs);
        const sql = getSql();

        const prev = await sql`
            SELECT best_ms FROM utopia_timetrials
            WHERE course_id = ${courseId} AND user_id = ${user.id}
            LIMIT 1
        `;
        const isPB = !prev.length || timeMs < prev[0].best_ms;

        if (isPB) {
            await sql`
                INSERT INTO utopia_timetrials (course_id, user_id, player_tag, best_ms, rank, updated_at)
                VALUES (${courseId}, ${user.id}, ${user.player_tag}, ${timeMs}, ${rank}, NOW())
                ON CONFLICT (course_id, user_id)
                DO UPDATE SET
                    best_ms = LEAST(utopia_timetrials.best_ms, EXCLUDED.best_ms),
                    rank = CASE WHEN EXCLUDED.best_ms < utopia_timetrials.best_ms THEN EXCLUDED.rank ELSE utopia_timetrials.rank END,
                    player_tag = EXCLUDED.player_tag,
                    updated_at = NOW()
            `;
        }

        const rows = await sql`
            SELECT player_tag, best_ms, rank, updated_at
            FROM utopia_timetrials
            WHERE course_id = ${courseId}
            ORDER BY best_ms ASC
            LIMIT 10
        `;
        metric('utopia.timetrial.submit', 1, { course: courseId, rank, outcome: 'success' });
        return jsonResponse({ mode: 'online', courseId, rank, isPB, bestMs: isPB ? timeMs : prev[0].best_ms, leaderboard: rows }, 200);
    } catch (err) {
        console.error('POST /api/timetrials error:', err);
        metric('utopia.timetrial.submit', 1, { outcome: 'error' });
        return jsonResponse({ error: 'Failed to submit time trial' }, 500);
    } finally {
        metric('utopia.timetrial.submit_ms', performance.now() - startedAt);
    }
}
