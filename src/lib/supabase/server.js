import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { connection } from 'next/server';

// Cliente con la sesión del usuario (cookies). Usar en Server Components,
// Server Actions y Route Handlers que dependen de quién está logueado.
export async function createClient() {
  const cookieStore = await cookies();
  // Todo lo que depende de la sesión se renderiza por request: Supabase usa
  // Date.now() al validar el token y no debe entrar en el prerender (cacheComponents).
  await connection();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Llamado desde un Server Component: el proxy refresca la sesión.
          }
        },
      },
    }
  );
}
