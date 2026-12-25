import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

const ADMIN_EMAILS = new Set(['hosen3919@gmail.com']);

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  fullName?: string;
  avatarUrl?: string;
  phone?: string;
  city?: string;
  requestedRole?: 'customer' | 'merchant';
}) {
  try {
    const normalizedEmail = params.email.trim().toLowerCase();
    const isAdmin = ADMIN_EMAILS.has(normalizedEmail);

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, params.uid))
      .limit(1);

    const resolvedRole = isAdmin
      ? 'admin'
      : existing[0]?.role ?? params.requestedRole ?? 'customer';

    const result = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: normalizedEmail,
        fullName: params.fullName?.trim() || existing[0]?.fullName || 'Cyprus Rescuer',
        avatarUrl: params.avatarUrl || existing[0]?.avatarUrl || '',
        phone: params.phone?.trim() || existing[0]?.phone || '+357 99 123456',
        city: params.city?.trim() || existing[0]?.city || 'Nicosia',
        role: resolvedRole,
        merchantId: resolvedRole === 'merchant' || isAdmin ? 1 : existing[0]?.merchantId ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          ...(params.fullName?.trim() ? { fullName: params.fullName.trim() } : {}),
          ...(params.avatarUrl ? { avatarUrl: params.avatarUrl } : {}),
          ...(params.phone?.trim() ? { phone: params.phone.trim() } : {}),
          ...(params.city?.trim() ? { city: params.city.trim() } : {}),
          ...(isAdmin ? { role: 'admin', merchantId: 1 } : {}),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Unable to synchronize user profile.', { cause: error });
  }
}

export async function findUserByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in findUserByUid:', error);
    throw new Error('Unable to load user profile.', { cause: error });
  }
}
