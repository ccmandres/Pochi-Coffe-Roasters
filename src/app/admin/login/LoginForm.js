'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const inputClass =
  'mt-1 block w-full rounded-xl border border-pochi-border bg-white px-4 py-2.5 text-sm text-pochi-dark focus:outline-none focus:ring-2 focus:ring-pochi-orange';

export default function LoginForm({ searchParams }) {
  const params = use(searchParams);
  const router = useRouter();
  const [error, setError] = useState(
    params?.error === 'no-admin' ? 'Tu cuenta no tiene permisos de encargado.' : ''
  );
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: String(form.get('email')),
      password: String(form.get('password')),
    });
    if (signInError) {
      setError('Correo o contraseña incorrectos.');
      setLoading(false);
      return;
    }
    router.replace('/admin');
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block text-sm font-medium text-pochi-dark">
        Correo
        <input name="email" type="email" required autoComplete="email" className={inputClass} />
      </label>
      <label className="block text-sm font-medium text-pochi-dark">
        Contraseña
        <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
      </label>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="w-full inline-flex items-center justify-center gap-2 bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold py-3 rounded-xl text-sm disabled:opacity-60"
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        Ingresar
      </button>
    </form>
  );
}
