import { executeStatement } from '../d1Client';

export interface AuditRecordInput {
  actorUserId: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  outcome: 'success' | 'denied' | 'failure';
  ipHash: string | null;
  metadata?: Record<string, unknown>;
}

export async function writeAuditRecord(db: D1Database, entry: AuditRecordInput): Promise<void> {
  const id = `aud_${crypto.randomUUID()}`;
  const metadataJson = JSON.stringify(entry.metadata ?? {});
  await executeStatement(
    db,
    `INSERT INTO audit_records (
       id, actor_user_id, action, target_type, target_id, outcome, ip_hash, metadata_json
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      entry.actorUserId,
      entry.action,
      entry.targetType,
      entry.targetId,
      entry.outcome,
      entry.ipHash,
      metadataJson,
    ]
  );
}
