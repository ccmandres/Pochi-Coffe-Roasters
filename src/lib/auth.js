import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

// Devuelve { supabase, user } si quien navega es admin; si no, redirige al login.
export async function requireAdmin() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect('/admin/login');

  const { data: isAdmin, error } = await supabase.rpc('is_admin');
  if (error || !isAdmin) redirect('/admin/login?error=no-admin');

  return { supabase, user: { id: userId, email: data.claims.email } };
}

// Variante para Route Handlers: no redirige, devuelve null si no es admin.
export async function getAdminOrNull() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return null;
  const { data: isAdmin } = await supabase.rpc('is_admin');
  return isAdmin ? { supabase, user: { id: data.claims.sub, email: data.claims.email } } : null;
}
