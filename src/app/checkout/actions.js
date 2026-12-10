'use server';

import { updateTag } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/public';

// Crea la orden vía RPC. Los precios, descuentos de promociones, el stock y el
// costo de envío se calculan en la base de datos; el cliente solo envía IDs y cantidades.
export async function placeOrder(prevState, formData) {
  let items;
  try {
    items = JSON.parse(String(formData.get('items') ?? '[]'));
  } catch {
    return { error: 'No pudimos leer tu carrito. Recarga la página e intenta de nuevo.' };
  }
  if (!Array.isArray(items) || items.length === 0) {
    return { error: 'Tu carrito está vacío.' };
  }

  const values = {
    customer_name: String(formData.get('customer_name') ?? ''),
    email: String(formData.get('email') ?? ''),
    phone: String(formData.get('phone') ?? ''),
    delivery_method: String(formData.get('delivery_method') ?? ''),
    address: String(formData.get('address') ?? ''),
    comuna: String(formData.get('comuna') ?? ''),
    notes: String(formData.get('notes') ?? ''),
    is_gift: formData.get('is_gift') === 'on',
    gift_message: String(formData.get('gift_message') ?? '').slice(0, 300),
  };

  const payload = {
    ...values,
    items: items.map((i) => ({
      variant_id: String(i.variantId),
      grind: i.grind ?? null,
      quantity: Number(i.quantity),
    })),
  };

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc('create_order', { payload });

  if (error) {
    // Los mensajes de validación de la RPC están en español y son seguros de mostrar.
    const friendly = error.code === 'P0001' ? error.message : 'No pudimos crear tu pedido. Intenta nuevamente.';
    if (error.code !== 'P0001') console.error('create_order', error);
    return { error: friendly, values };
  }

  updateTag('products'); // el stock cambió
  const order = Array.isArray(data) ? data[0] : data;
  return { orderId: order.id };
}
