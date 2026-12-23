import { metric } from '@vercel/functions';
import { getSql, hasDatabase } from '../lib/db.js';
import { requireSession, loadFullState, jsonResponse } from '../lib/auth.js';

export async function POST(request) {
    const startedAt = performance.now();
    try {
        if (!hasDatabase()) {
            return jsonResponse({ mode: 'local' }, 200);
        }
        const user = await requireSession(request);
        if (!user) return jsonResponse({ error: 'Unauthorized' }, 401);

        const body = await request.json().catch(() => ({}));
        const delta = Math.max(0, Math.min(250, Math.floor(Number(body.rings) || 0)));
        const topSpeed = Math.max(0, Math.min(250, Math.floor(Number(body.topSpeed) || 0)));

        const sql = getSql();
        if (delta > 0 || topSpeed > user.top_speed) {
            await sql`
                UPDATE utopia_users
                SET rings = rings + ${delta},
                    total_rings_earned = total_rings_earned + ${delta},
                    top_speed = GREATEST(top_speed, ${topSpeed}),
                    updated_at = NOW()
                WHERE id = ${user.id}
            `;
        }

        const state = await loadFullState(user.id);
        metric('utopia.rings.banked', delta || 1, { outcome: 'success' });
        return jsonResponse(state, 200);
    } catch (err) {
        console.error('POST /api/rings error:', err);
        metric('utopia.rings.banked', 1, { outcome: 'error' });
        return jsonResponse({ error: 'Failed to bank rings' }, 500);
    } finally {
        metric('utopia.rings.duration_ms', performance.now() - startedAt);
    }
}
