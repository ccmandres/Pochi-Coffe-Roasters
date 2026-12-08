'use client';

import { useActionState, useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { deleteOrder, updateOrderStatus } from '@/app/admin/actions';

// Siguiente paso natural según el estado actual.
const FLOW = {
  pendiente_pago: [{ status: 'pagado', label: 'Confirmar pago recibido', primary: true }],
  pagado: [{ status: 'en_preparacion', label: 'Marcar en preparación', primary: true }],
  en_preparacion: [{ status: 'enviado', label: 'Marcar enviado / listo para retiro', primary: true }],
  enviado: [{ status: 'entregado', label: 'Marcar entregado', primary: true }],
  entregado: [],
  cancelado: [{ status: 'pendiente_pago', label: 'Reactivar pedido' }],
};

const btnBase =
  'inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-60';
const btnStyles = {
  primary: 'bg-pochi-orange hover:bg-pochi-orange-hover text-white',
  secondary: 'bg-white border border-pochi-border text-pochi-dark hover:border-pochi-blue',
  danger: 'bg-white border border-red-200 text-red-700 hover:bg-red-50',
  dangerSolid: 'bg-red-600 hover:bg-red-700 text-white',
};

// Confirmación en la propia página (los diálogos nativos pueden estar bloqueados).
function ConfirmBox({ message, confirmLabel, onCancel, pending, children }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 space-y-3">
      <p className="text-sm text-red-800">{message}</p>
      <div className="flex flex-wrap gap-3">
        {children}
        <button type="button" onClick={onCancel} disabled={pending} className={`${btnBase} ${btnStyles.secondary}`}>
          Volver
        </button>
      </div>
      <span className="sr-only">{confirmLabel}</span>
    </div>
  );
}

export default function OrderStatusActions({ orderId, status }) {
  const [state, statusAction, statusPending] = useActionState(updateOrderStatus, null);
  const [deleteState, deleteAction, deletePending] = useActionState(deleteOrder, null);
  const [confirming, setConfirming] = useState(null); // 'cancel' | 'delete' | null
  const pending = statusPending || deletePending;

  const nextSteps = FLOW[status] ?? [];
  const canCancel = status !== 'cancelado' && status !== 'entregado';
  const canDelete = status === 'cancelado';
  const error = state?.error || deleteState?.error;

  if (confirming === 'cancel') {
    return (
      <form action={statusAction} onSubmit={() => setConfirming(null)}>
        <input type="hidden" name="orderId" value={orderId} />
        <ConfirmBox
          message="¿Cancelar este pedido? El stock se devolverá al inventario. Podrás reactivarlo o eliminarlo después."
          confirmLabel="Confirmar cancelación"
          onCancel={() => setConfirming(null)}
          pending={pending}
        >
          <button name="status" value="cancelado" disabled={pending} className={`${btnBase} ${btnStyles.dangerSolid}`}>
            {statusPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Sí, cancelar pedido
          </button>
        </ConfirmBox>
      </form>
    );
  }

  if (confirming === 'delete') {
    return (
      <form action={deleteAction}>
        <input type="hidden" name="orderId" value={orderId} />
        <ConfirmBox
          message="¿Eliminar este pedido definitivamente? Desaparecerá del panel y del Excel. Esta acción no se puede deshacer."
          confirmLabel="Confirmar eliminación"
          onCancel={() => setConfirming(null)}
          pending={pending}
        >
          <button disabled={pending} className={`${btnBase} ${btnStyles.dangerSolid}`}>
            {deletePending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            Sí, eliminar
          </button>
        </ConfirmBox>
        {deleteState?.error && <p role="alert" className="text-sm text-red-700 mt-2">{deleteState.error}</p>}
      </form>
    );
  }

  if (nextSteps.length === 0 && !canCancel && !canDelete) {
    return <p className="text-sm text-pochi-gray">Pedido finalizado.</p>;
  }

  return (
    <div className="space-y-3">
      <form action={statusAction} className="flex flex-wrap gap-3">
        <input type="hidden" name="orderId" value={orderId} />
        {nextSteps.map((a) => (
          <button
            key={a.status}
            name="status"
            value={a.status}
            disabled={pending}
            className={`${btnBase} ${a.primary ? btnStyles.primary : btnStyles.secondary}`}
          >
            {statusPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {a.label}
          </button>
        ))}
        {canCancel && (
          <button type="button" onClick={() => setConfirming('cancel')} disabled={pending} className={`${btnBase} ${btnStyles.danger}`}>
            Cancelar pedido
          </button>
        )}
        {canDelete && (
          <button type="button" onClick={() => setConfirming('delete')} disabled={pending} className={`${btnBase} ${btnStyles.danger}`}>
            <Trash2 className="w-4 h-4" />
            Eliminar pedido
          </button>
        )}
      </form>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
