import { createAdminClient } from '@/lib/supabase/admin';
import type { AuditAction, Database } from '@/types/database';

type AuditLogInsert = Database['public']['Tables']['audit_logs']['Insert'];

interface LogAuditParams {
  userId?: string;
  action: AuditAction;
  tableName?: string;
  recordId?: string;
  ip?: string;
  userAgent?: string;
}

/**
 * Insert an audit log entry using the admin client (bypasses RLS).
 * This should only be called server-side (API routes, server actions).
 */
export async function logAudit(params: LogAuditParams): Promise<void> {
  const supabase = createAdminClient();

  const row: AuditLogInsert = {
    user_id: params.userId ?? null,
    action: params.action,
    table_name: params.tableName ?? null,
    record_id: params.recordId ?? null,
    ip_address: params.ip ?? null,
    user_agent: params.userAgent ?? null,
  };

  const { error } = await supabase.from('audit_logs').insert(row as never);

  if (error) {
    console.error('[audit] Failed to write audit log:', error.message);
  }
}
