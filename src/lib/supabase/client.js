import { createBrowserClient } from '@supabase/ssr';

// Cliente del navegador (login del panel y subida de imágenes).
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}
