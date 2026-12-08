'use client';

import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { saveSettings } from '@/app/admin/actions';

const inputClass =
  'mt-1 block w-full rounded-xl border border-pochi-border bg-white px-3 py-2 text-sm text-pochi-dark focus:outline-none focus:ring-2 focus:ring-pochi-orange';

function Field({ label, name, defaultValue, hint, ...props }) {
  return (
    <label className="block text-sm font-medium text-pochi-dark">
      {label}
      <input name={name} defaultValue={defaultValue ?? ''} className={inputClass} {...props} />
      {hint && <span className="block text-xs text-pochi-gray font-normal mt-1">{hint}</span>}
    </label>
  );
}

export default function SettingsForm({ settings }) {
  const [state, formAction, pending] = useActionState(saveSettings, null);

  return (
    <form action={formAction} className="space-y-6">
      <section className="bg-white rounded-2xl border border-pochi-border p-6 space-y-4">
        <h2 className="font-serif font-bold text-lg text-pochi-blue">WhatsApp para comprobantes</h2>
        <Field
          label="Número de WhatsApp"
          name="whatsapp_number"
          defaultValue={settings.whatsapp_number}
          required
          inputMode="tel"
          hint="Con código de país, sin + ni espacios. Ej: 56912345678. A este número llegan los comprobantes."
        />
      </section>

      <section className="bg-white rounded-2xl border border-pochi-border p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <h2 className="font-serif font-bold text-lg text-pochi-blue md:col-span-2">Datos para transferencia</h2>
        <Field label="Banco" name="bank_name" defaultValue={settings.bank_name} />
        <Field label="Tipo de cuenta" name="account_type" defaultValue={settings.account_type} />
        <Field label="N.º de cuenta" name="account_number" defaultValue={settings.account_number} />
        <Field label="RUT" name="rut" defaultValue={settings.rut} />
        <Field label="Titular" name="holder" defaultValue={settings.holder} />
        <Field label="Correo" name="transfer_email" type="email" defaultValue={settings.transfer_email} />
      </section>

      <section className="bg-white rounded-2xl border border-pochi-border p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <h2 className="font-serif font-bold text-lg text-pochi-blue md:col-span-2">Entrega</h2>
        <Field
          label="Costo de despacho (CLP)"
          name="shipping_cost"
          type="number"
          min={0}
          defaultValue={settings.shipping_cost}
          hint="Se suma al total cuando el cliente elige despacho. 0 = gratis."
        />
        <Field label="Dirección / indicaciones de retiro" name="pickup_address" defaultValue={settings.pickup_address} />
      </section>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 bg-pochi-orange hover:bg-pochi-orange-hover text-white font-semibold px-6 py-3 rounded-xl text-sm disabled:opacity-60"
        >
          {pending && <Loader2 className="w-4 h-4 animate-spin" />}
          Guardar configuración
        </button>
        {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state?.ok && <p className="text-sm text-emerald-700">{state.message}</p>}
      </div>
    </form>
  );
}
