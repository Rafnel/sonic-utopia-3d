import crypto from 'node:crypto';
import { metric } from '@vercel/functions';
import { getSql, hasDatabase } from '../../lib/db.js';
import { requireSession, loadFullState, jsonResponse, randomChaoName } from '../../lib/auth.js';
import { findCatalogItem } from '../../lib/catalog.js';

export async function POST(request) {
    const startedAt = performance.now();
    let actionType = 'unknown';
    try {
        if (!hasDatabase()) {
            return jsonResponse({ mode: 'local' }, 200);
        }
        const user = await requireSession(request);
        if (!user) return jsonResponse({ error: 'Unauthorized' }, 401);

        const body = await request.json().catch(() => ({}));
        actionType = String(body.action || '');
        const sql = getSql();

        if (actionType === 'buy') {
            const item = findCatalogItem(String(body.itemId || ''));
            if (!item) return jsonResponse({ error: 'Unknown item' }, 400);

            const updated = await sql`
                UPDATE utopia_users
                SET rings = rings - ${item.price}, updated_at = NOW()
                WHERE id = ${user.id} AND rings >= ${item.price}
                RETURNING id
            `;
            if (updated.length === 0) {
                return jsonResponse({ error: 'Not enough rings!' }, 400);
            }

            if (item.category === 'eggs') {
                const countRows = await sql`SELECT COUNT(*)::int AS c FROM utopia_chao WHERE user_id = ${user.id}`;
                if ((countRows[0]?.c || 0) >= 8) {
                    await sql`UPDATE utopia_users SET rings = rings + ${item.price} WHERE id = ${user.id}`;
                    return jsonResponse({ error: 'Garden is full (max 8 Chao)!' }, 400);
                }
                const chaoId = `chao_${crypto.randomBytes(8).toString('hex')}`;
                const px = (Math.random() - 0.5) * 20;
                const pz = 2 + Math.random() * 14;
                await sql`
                    INSERT INTO utopia_chao (id, user_id, name, variant, stage, pos_x, pos_z)
                    VALUES (${chaoId}, ${user.id}, ${randomChaoName()}, ${item.variant}, 'egg', ${px}, ${pz})
                `;
            } else {
                await sql`
                    INSERT INTO utopia_inventory (user_id, item_id, quantity)
                    VALUES (${user.id}, ${item.id}, 1)
                    ON CONFLICT (user_id, item_id) DO UPDATE SET quantity = utopia_inventory.quantity + 1
                `;
            }
        } else if (actionType === 'harvest') {
            // Free garden fruit shaken from a 3D Chao Garden palm tree!
            await sql`
                INSERT INTO utopia_inventory (user_id, item_id, quantity)
                VALUES (${user.id}, 'fruit_garden', 1)
                ON CONFLICT (user_id, item_id) DO UPDATE SET quantity = LEAST(25, utopia_inventory.quantity + 1)
            `;
        } else if (actionType === 'pet') {
            const chaoId = String(body.chaoId || '');
            await sql`
                UPDATE utopia_chao
                SET happiness = LEAST(100, happiness + 10),
                    alignment = LEAST(100, alignment + 2),
                    updated_at = NOW()
                WHERE id = ${chaoId} AND user_id = ${user.id}
            `;
        } else if (actionType === 'hatch') {
            const chaoId = String(body.chaoId || '');
            await sql`
                UPDATE utopia_chao
                SET stage = 'child', happiness = LEAST(100, happiness + 15), updated_at = NOW()
                WHERE id = ${chaoId} AND user_id = ${user.id} AND stage = 'egg'
            `;
        } else if (actionType === 'feed') {
            const chaoId = String(body.chaoId || '');
            const item = findCatalogItem(String(body.itemId || ''));
            if (!item || item.category !== 'fruits') {
                return jsonResponse({ error: 'Invalid fruit' }, 400);
            }
            const dec = await sql`
                UPDATE utopia_inventory
                SET quantity = quantity - 1
                WHERE user_id = ${user.id} AND item_id = ${item.id} AND quantity > 0
                RETURNING quantity
            `;
            if (dec.length === 0) return jsonResponse({ error: 'No fruit left!' }, 400);

            const swimGain = item.stat === 'swim' ? item.gain : 0;
            const flyGain = item.stat === 'fly' ? item.gain : 0;
            const runGain = item.stat === 'run' ? item.gain : 0;
            const powerGain = item.stat === 'power' ? item.gain : 0;
            const staminaGain = item.stat === 'stamina' ? item.gain : 2;
            const alignGain = item.stat === 'hero' || item.stat === 'dark' ? item.gain : 0;

            await sql`
                UPDATE utopia_chao
                SET swim = LEAST(99, swim + ${swimGain}),
                    fly = LEAST(99, fly + ${flyGain}),
                    run = LEAST(99, run + ${runGain}),
                    power = LEAST(99, power + ${powerGain}),
                    stamina = LEAST(99, stamina + ${staminaGain}),
                    hunger = LEAST(100, hunger + ${item.hunger || 25}),
                    happiness = LEAST(100, happiness + ${item.happiness || 8}),
                    alignment = GREATEST(-100, LEAST(100, alignment + ${alignGain})),
                    stage = CASE
                        WHEN stage = 'child' AND (swim + fly + run + power + stamina) >= 35 THEN 'adult'
                        ELSE stage
                    END,
                    updated_at = NOW()
                WHERE id = ${chaoId} AND user_id = ${user.id} AND stage != 'egg'
            `;
        } else if (actionType === 'equip_hat') {
            const chaoId = String(body.chaoId || '');
            const hatId = body.hatId ? String(body.hatId) : null;
            if (hatId) {
                const inv = await sql`SELECT quantity FROM utopia_inventory WHERE user_id = ${user.id} AND item_id = ${hatId} LIMIT 1`;
                if (!inv.length || inv[0].quantity <= 0) {
                    return jsonResponse({ error: 'Hat not owned' }, 400);
                }
            }
            await sql`
                UPDATE utopia_chao SET hat = ${hatId}, updated_at = NOW()
                WHERE id = ${chaoId} AND user_id = ${user.id}
            `;
        } else {
            return jsonResponse({ error: 'Unknown action' }, 400);
        }

        const state = await loadFullState(user.id);
        metric('utopia.chao.action', 1, { action: actionType, outcome: 'success' });
        return jsonResponse(state, 200);
    } catch (err) {
        console.error('POST /api/chao/action error:', err);
        metric('utopia.chao.action', 1, { action: actionType, outcome: 'error' });
        return jsonResponse({ error: 'Chao action failed' }, 500);
    } finally {
        metric('utopia.chao.duration_ms', performance.now() - startedAt, { action: actionType });
    }
}
