'use client';

import { use, useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { signIn } from '@/app/admin/actions';

const inputClass =
  'mt-1 block w-full rounded-xl border border-pochi-border bg-white px-4 py-2.5 text-sm text-pochi-dark focus:outline-none focus:ring-2 focus:ring-pochi-orange';

export default function LoginForm({ searchParams }) {
  const params = use(searchParams);
  const [state, formAction, pending] = useActionState(
    signIn,
    params?.error === 'no-admin' ? { error: 'Tu cuenta no tiene permisos de encargado.' } : null
  );

  return (
    <form action={formAction} className="space-y-4">
      <label className="block text-sm font-medium text-pochi-dark">
        Correo
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state?.email ?? ''}
          className={inputClass}
        />
      </label>
      <label className="block text-sm font-medium text-pochi-dark">
        Contraseña
        <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
      </label>
      {state?.error && !pending && (
        <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full inline-flex items-center justify-center gap-2 bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold py-3 rounded-xl text-sm disabled:opacity-60"
      >
        {pending && <Loader2 className="w-4 h-4 animate-spin" />}
        {pending ? 'Ingresando…' : 'Ingresar'}
      </button>
    </form>
  );
}
