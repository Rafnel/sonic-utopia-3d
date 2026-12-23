import { metric } from '@vercel/functions';
import { hasDatabase } from '../lib/db.js';
import { getOrCreateSession, loadFullState, jsonResponse } from '../lib/auth.js';
import { CATALOG } from '../lib/catalog.js';

export async function GET(request) {
    const startedAt = performance.now();
    try {
        if (!hasDatabase()) {
            metric('utopia.account.loaded', 1, { outcome: 'no_db' });
            return jsonResponse({ mode: 'local', catalog: CATALOG }, 200);
        }
        const { user, isNew, setCookie } = await getOrCreateSession(request);
        const state = await loadFullState(user.id);
        metric('utopia.account.loaded', 1, { outcome: 'success', is_new: String(isNew) });
        return jsonResponse(state, 200, setCookie);
    } catch (err) {
        console.error('GET /api/me error:', err);
        metric('utopia.account.loaded', 1, { outcome: 'error' });
        return jsonResponse({ error: 'Failed to load account' }, 500);
    } finally {
        metric('utopia.account.duration_ms', performance.now() - startedAt);
    }
}
