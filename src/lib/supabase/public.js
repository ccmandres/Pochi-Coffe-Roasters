import 'server-only';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

// Cliente anónimo sin cookies: seguro de usar dentro de funciones 'use cache'
// y para RPCs públicas (create_order, get_order_public).
export function createPublicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
