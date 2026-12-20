import { demoMode } from './config.js';
import { getClient } from './auth.js';
export const tables = ['profiles', 'programs', 'enrollments', 'title_proposals', 'tasks', 'task_assignments', 'submissions', 'reviews', 'guidance', 'documents', 'modules', 'announcements', 'sempro_sessions', 'sempro_scores', 'notifications', 'audit_log'];
export async function loadData(userId) {
  if (demoMode) {
    return (await import('./demo.js')).loadDemo(userId);
  }
  const db = await getClient();
  const result = await Promise.all(tables.map(async table => {
    // Paginate to avoid silently truncating audit/history after 1,000 rows.
    const rows = [];
    for (let offset = 0;; offset += 500) {
      const {
        data,
        error
      } = await db.from(table).select('*').order('id').range(offset, offset + 499);
      if (error) {
        throw new Error(`Gagal memuat ${table}: ${error.message}`);
      }
      rows.push(...data);
      if (data.length < 500) {
        break;
      }
    }
    return [table, rows];
  }));
  const {
    data: now,
    error
  } = await db.rpc('server_now');
  if (error) {
    throw error;
  }
  return {
    ...Object.fromEntries(result),
    now
  };
}
export async function mutate(action, payload, userId) {
  if (demoMode) {
    return (await import('./demo.js')).mutateDemo(action, payload, userId);
  }
  const {
    error
  } = await (await getClient()).rpc('app_action', {
    p_action: action,
    p_data: payload
  });
  if (error) {
    throw new Error(error.message);
  }
}
