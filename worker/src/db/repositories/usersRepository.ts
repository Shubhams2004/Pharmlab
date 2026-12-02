import { executeStatement, queryAll, queryFirst } from '../d1Client';
import type { AuthenticatedUser, UserRole } from '../../types/env';

export interface UserRecord {
  id: string;
  email: string | null;
  display_name: string | null;
  role: UserRole;
  department: string | null;
  semester: string | null;
  status: 'active' | 'suspended' | 'deactivated';
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function findUserRoleById(
  db: D1Database,
  uid: string
): Promise<{ role: UserRole; status: 'active' | 'suspended' | 'deactivated' } | null> {
  return queryFirst<{ role: UserRole; status: 'active' | 'suspended' | 'deactivated' }>(
    db,
    'SELECT role, status FROM users WHERE id = ? LIMIT 1',
    [uid]
  );
}

export async function findUserById(db: D1Database, uid: string): Promise<UserRecord | null> {
  return queryFirst<UserRecord>(
    db,
    `SELECT id, email, display_name, role, department, semester, status,
            last_login_at, created_at, updated_at
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [uid]
  );
}

export async function upsertUserFromAuth(
  db: D1Database,
  authUser: AuthenticatedUser
): Promise<UserRecord> {
  const now = new Date().toISOString();

  // Never allow a client request to set role; only insert default 'student' on initial registration.
  await executeStatement(
    db,
    `INSERT INTO users (id, email, display_name, role, status, last_login_at, created_at, updated_at)
     VALUES (?, ?, ?, 'student', 'active', ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       email = COALESCE(excluded.email, users.email),
       last_login_at = excluded.last_login_at,
       updated_at = excluded.updated_at`,
    [authUser.uid, authUser.email, authUser.displayName, now, now, now]
  );

  const record = await findUserById(db, authUser.uid);
  if (!record) {
    throw new Error('Failed to retrieve user record after upsert.');
  }
  return record;
}

export async function updateUserProfile(
  db: D1Database,
  uid: string,
  profile: {
    displayName: string | null;
    department: string | null;
    semester: string | null;
  }
): Promise<UserRecord | null> {
  const now = new Date().toISOString();
  await executeStatement(
    db,
    `UPDATE users
     SET display_name = COALESCE(?, display_name),
         department = COALESCE(?, department),
         semester = COALESCE(?, semester),
         updated_at = ?
     WHERE id = ?`,
    [profile.displayName, profile.department, profile.semester, now, uid]
  );

  return findUserById(db, uid);
}

export async function listUsersPaginated(
  db: D1Database,
  limit: number,
  offset: number
): Promise<UserRecord[]> {
  return queryAll<UserRecord>(
    db,
    `SELECT id, email, display_name, role, department, semester, status,
            last_login_at, created_at, updated_at
     FROM users
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );
}
