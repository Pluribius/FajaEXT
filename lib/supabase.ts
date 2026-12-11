import { createClient } from '@supabase/supabase-js';
import { AppUser, SupabaseProfile, profileToAppUser } from './types';
export async function updatePaymentReceiptInSupabase(
  id: string,
  receiptUrl: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('payment_status').upsert({
      id,
      receipt_url: receiptUrl,
      payment_state: 'pending', // Moves to pending review once uploaded
      user_submitted_at: new Date().toISOString(),
    });

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Error al guardar comprobante' };
  }
}
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error('❌ Missing Supabase environment variables in lib/supabase.ts');
}

// Global Supabase client singleton
export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

// Caching and Deduplication Maps
const profileCache = new Map<string, { data: AppUser | null; timestamp: number }>();
const inFlightRequests = new Map<string, Promise<AppUser | null>>();
const CACHE_TTL = 15000; // 15-second cache window

/**
 * Fetch all users from Supabase database (users_info joined with contact_info, documents, verification_status, payment_status)
 */
export async function getUsersFromSupabase(): Promise<{
  success: boolean;
  users: AppUser[];
  error?: string;
}> {
  try {
    // 1. Prefer fetching via our internal API route which has full service-role database access[cite: 1, 4]
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/admin/users', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.users)) {
          return { success: true, users: json.users };
        }
      }
    }

    // 2. Direct client fallback (if authenticated session or direct access)[cite: 1, 4]
    const { data, error } = await supabase
      .from('users_info')
      .select('*, contact_info(*), documents(*), verification_status(*), payment_status(*)')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('[Supabase] Warning fetching users_info directly:', error.message);
      return { success: false, users: [], error: error.message };
    }

    if (!data || data.length === 0) {
      return { success: true, users: [] };
    }

    const { supabaseJoinedToAppUser } = await import('./types');
    const convertedUsers: AppUser[] = (data as any[]).map((row) =>
      supabaseJoinedToAppUser(row)
    );

    return { success: true, users: convertedUsers };
  } catch (err: any) {
    console.error('[Supabase] Exception fetching users:', err);
    return { success: false, users: [], error: err?.message || 'Error de conexión' };
  }
}

// Alias for backwards compatibility[cite: 1, 4]
export const getProfilesFromSupabase = getUsersFromSupabase;

/**
 * Fetch a single user profile by Auth/Profile UUID with in-flight deduplication & caching
 */
export async function getProfileById(id: string): Promise<AppUser | null> {
  if (!id) return null;

  const now = Date.now();
  const cached = profileCache.get(id);

  // 1. Return fresh cached data if available
  if (cached && now - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  // 2. If a request for this ID is already in flight, reuse the active promise (prevents connection storms)
  if (inFlightRequests.has(id)) {
    return inFlightRequests.get(id)!;
  }

  // 3. Create a single shared promise for this fetch operation
  const fetchPromise = (async () => {
    try {
      const { data, error } = await supabase
        .from('users_info')
        .select('*, contact_info(*), documents(*), verification_status(*), payment_status(*)')
        .eq('id', id)
        .maybeSingle();

      if (error || !data) {
        // Fallback: fetch via service-role endpoint if client direct query was blocked by RLS or relation limits
        if (typeof window !== 'undefined') {
          try {
            const res = await fetch('/api/admin/users', { cache: 'no-store' });
            if (res.ok) {
              const json = await res.json();
              if (json.success && Array.isArray(json.users)) {
                const found = json.users.find((u: AppUser) => u.id === id);
                if (found) {
                  profileCache.set(id, { data: found, timestamp: now });
                  return found;
                }
              }
            }
          } catch (fetchErr) {
            console.warn('[Supabase] Fallback fetch failed:', fetchErr);
          }
        }

        profileCache.set(id, { data: null, timestamp: now });
        return null;
      }

      const { supabaseJoinedToAppUser } = await import('./types');
      const convertedUser = supabaseJoinedToAppUser(data as any);

      profileCache.set(id, { data: convertedUser, timestamp: now });
      return convertedUser;
    } catch (err) {
      console.warn('[Supabase] Exception fetching profile by ID:', err);
      return null;
    } finally {
      // Remove from in-flight map once resolved
      inFlightRequests.delete(id);
    }
  })();

  inFlightRequests.set(id, fetchPromise);
  return fetchPromise;
}

/**
 * Create or update a profile in Supabase[cite: 1, 4]
 */
export async function upsertProfileInSupabase(user: {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  idNumber: string;
  idType?: boolean;
  idPhotoUrl?: string;
  workProofUrl?: string;
  company?: string;
  verificationStatus?: string;
  batchId?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const nameParts = user.fullName.trim().split(' ');
    const firstName = nameParts[0] || 'Usuario';
    const lastName = nameParts.slice(1).join(' ') || 'Registrado';

    // 1. Upsert users_info[cite: 1, 4]
    await supabase.from('users_info').upsert({
      id: user.id,
      first_name: firstName,
      last_name: lastName,
      id_number: user.idNumber.replace(/\D/g, ''),
      role: 'user',
      ID_Type: user.idType !== undefined ? user.idType : true,
    });

    // 2. Upsert contact_info[cite: 1, 4]
    await supabase.from('contact_info').upsert({
      id: user.id,
      email: user.email.toLowerCase().trim(),
      phone: user.phone || null,
    });

    // 3. Upsert documents
    if (user.idPhotoUrl || user.workProofUrl) {
      await supabase.from('documents').upsert({
        id: user.id,
        ...(user.idPhotoUrl ? { id_document_url: user.idPhotoUrl } : {}),
        ...(user.workProofUrl ? { work_proof_url: user.workProofUrl } : {}),
      });
    }

    // 4. Upsert verification_status[cite: 1, 4]
    const dbStatus =
      user.verificationStatus === 'aprobado'
        ? 'approved'
        : user.verificationStatus === 'rechazado'
          ? 'rejected'
          : 'pending';

    await supabase.from('verification_status').upsert({
      id: user.id,
      status: dbStatus,
      verified_at: dbStatus === 'approved' ? new Date().toISOString() : null,
      company: user.company || null,
    });

    // 5. Upsert payment_status if batchId[cite: 1, 4]
    if (user.batchId) {
      await supabase.from('payment_status').upsert({
        id: user.id,
        payment_state: 'pending',
        batch_id: user.batchId,
      });
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Error al guardar perfil' };
  }
}

/**
 * Update user general profile info[cite: 1, 4]
 */
export async function updateUserInSupabase(
  id: string,
  updates: {
    fullName?: string;
    email?: string;
    phone?: string;
    idNumber?: string;
    idType?: boolean;
    role?: string;
    status?: 'aprobado' | 'pendiente' | 'rechazado';
    batchId?: string;
    idPhotoUrl?: string;
    company?: string;
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: id, ...updates }),
      });
      if (res.ok) {
        return { success: true };
      }
    }

    const userInfoUpdates: any = {};
    if (updates.fullName) {
      const nameParts = updates.fullName.trim().split(' ');
      userInfoUpdates.first_name = nameParts[0] || 'Usuario';
      userInfoUpdates.last_name = nameParts.slice(1).join(' ') || 'Registrado';
    }
    if (updates.idNumber) {
      userInfoUpdates.id_number = updates.idNumber.replace(/\D/g, '');
    }
    if (updates.idType !== undefined) {
      userInfoUpdates.ID_Type = updates.idType;
    }
    if (updates.role) {
      userInfoUpdates.role = updates.role === 'admin' ? 'admin' : updates.role === 'viewer' ? 'viewer' : 'user';
    }
    if (Object.keys(userInfoUpdates).length > 0) {
      await supabase.from('users_info').update(userInfoUpdates).eq('id', id);
    }

    if (updates.email || updates.phone !== undefined) {
      const contactUpdates: any = {};
      if (updates.email) contactUpdates.email = updates.email.trim().toLowerCase();
      if (updates.phone !== undefined) contactUpdates.phone = updates.phone || null;
      await supabase.from('contact_info').update(contactUpdates).eq('id', id);
    }

    if (updates.idPhotoUrl) {
      await supabase.from('documents').upsert({
        id,
        id_document_url: updates.idPhotoUrl,
      });
    }

    if (updates.company !== undefined) {
      await supabase.from('verification_status').update({ company: updates.company }).eq('id', id);
    }


    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Error actualizando usuario' };
  }
}

/**
 * Update user verification status in Supabase[cite: 1, 4]
 */
export async function updateVerificationInSupabase(
  id: string,
  status: 'aprobado' | 'pendiente' | 'rechazado',
  batchId?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: id, status, batchId }),
      });
      if (res.ok) {
        return { success: true };
      }
    }

    const dbStatus =
      status === 'aprobado' ? 'approved' : status === 'rechazado' ? 'rejected' : 'pending';

    const { error } = await supabase.from('verification_status').upsert({
      id,
      status: dbStatus,
      verified_at: status === 'aprobado' ? new Date().toISOString() : null,
    });

    if (error) {
      console.warn('[Supabase] Error updating verification status:', error.message);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message };
  }
}

/**
 * Bulk update verification status for multiple users[cite: 1, 4]
 */
export async function bulkUpdateVerificationInSupabase(
  userIds: string[],
  status: 'aprobado' | 'pendiente' | 'rechazado'
): Promise<{ success: boolean; error?: string }> {
  try {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userIds, status }),
      });
      if (res.ok) {
        return { success: true };
      }
    }
    return { success: false, error: 'Failed to update users' };
  } catch (err: any) {
    return { success: false, error: err?.message };
  }
}

/**
 * Delete user from Supabase[cite: 1, 4]
 */
export async function deleteUserFromSupabase(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        return { success: true };
      }
    }
    return { success: false, error: 'Failed to delete user' };
  } catch (err: any) {
    return { success: false, error: err?.message };
  }
}

/**
 * Bulk delete users from Supabase
 */
export async function bulkDeleteUsersFromSupabase(userIds: string[]): Promise<{ success: boolean; error?: string }> {
  try {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userIds }),
      });
      if (res.ok) {
        return { success: true };
      }
    }
    return { success: false, error: 'Failed to bulk delete users' };
  } catch (err: any) {
    return { success: false, error: err?.message };
  }
}

/**
 * Test connectivity to the Supabase backend[cite: 1, 4]
 */
export async function checkSupabaseConnection(): Promise<{
  connected: boolean;
  message: string;
  profileCount?: number;
}> {
  try {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/admin/users');
      if (res.ok) {
        const json = await res.json();
        return {
          connected: true,
          message: 'Supabase conectado exitosamente',
          profileCount: json.count || json.users?.length || 0,
        };
      }
    }

    const { count, error } = await supabase
      .from('users_info')
      .select('*', { count: 'exact', head: true });

    if (error) {
      return {
        connected: false,
        message: `Error Supabase: ${error.message}`,
      };
    }

    return {
      connected: true,
      message: 'Supabase conectado exitosamente',
      profileCount: count ?? 0,
    };
  } catch (err: any) {
    return {
      connected: false,
      message: `Fallo de conexión: ${err?.message || 'Inaccesible'}`,
    };
  }
}

/**
 * Resend confirmation email via Supabase Auth[cite: 1, 4]
 */
export async function resendConfirmationEmail(email: string): Promise<{
  success: boolean;
  message?: string;
  error?: string;
}> {
  try {
    const cleanEmail = email.trim().toLowerCase();
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
    });

    if (error) {
      console.warn('[Supabase] Resend error:', error.message);
      return { success: false, error: error.message };
    }

    return {
      success: true,
      message: `Correo de confirmación enviado exitosamente a ${cleanEmail}`,
    };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Error reenviando correo' };
  }
}

/**
 * Update user email in Supabase Auth & public.profiles[cite: 1, 4]
 */
export async function updateUserEmail(
  newEmail: string,
  userId?: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const cleanEmail = newEmail.trim().toLowerCase();

    const { data: authData, error: authError } = await supabase.auth.updateUser({
      email: cleanEmail,
    });

    if (authError) {
      console.warn('[Supabase] Update email error:', authError.message);
    }

    if (userId) {
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          email: cleanEmail,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId);

      if (profileError) {
        console.warn('[Supabase] Profiles table email update note:', profileError.message);
      }
    }

    return {
      success: true,
      message: `Correo actualizado a ${cleanEmail}. Se ha enviado una verificación al nuevo buzón.`,
    };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Error al actualizar el correo electrónico' };
  }
}

/**
 * Update user password in Supabase Auth[cite: 1, 4]
 */
export async function updateUserPassword(newPassword: string): Promise<{
  success: boolean;
  message?: string;
  error?: string;
}> {
  try {
    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      console.warn('[Supabase] Update password error:', error.message);
      return { success: false, error: error.message };
    }

    return {
      success: true,
      message: 'Contraseña actualizada exitosamente en el sistema de seguridad.',
    };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Error al actualizar la contraseña' };
  }
}