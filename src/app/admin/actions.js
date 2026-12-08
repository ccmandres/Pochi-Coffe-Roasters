'use server';

import { redirect } from 'next/navigation';
import { refresh, updateTag } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { ORDER_STATUSES } from '@/lib/format';
import { isValidVideoUrl } from '@/lib/video';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toInt(value, { min = 0, allowNull = false } = {}) {
  const raw = String(value ?? '').replace(/[^\d-]/g, '');
  if (raw === '') return allowNull ? null : min;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? Math.max(min, n) : allowNull ? null : min;
}

function slugify(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

// ---------- Sesión ----------
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/admin/login');
}

// ---------- Pedidos ----------
export async function updateOrderStatus(prevState, formData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('orderId'));
  const status = String(formData.get('status'));
  if (!UUID_RE.test(id) || !ORDER_STATUSES.some((s) => s.value === status)) {
    return { error: 'Datos inválidos' };
  }

  const { error } = await supabase.from('orders').update({ status }).eq('id', id);
  if (error) return { error: error.message };

  updateTag('products'); // cancelar/reactivar mueve stock
  refresh();
  return { ok: true };
}

// Solo pedidos cancelados (la política RLS también lo exige).
export async function deleteOrder(prevState, formData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('orderId'));
  if (!UUID_RE.test(id)) return { error: 'Datos inválidos' };

  const { data, error } = await supabase
    .from('orders')
    .delete()
    .eq('id', id)
    .eq('status', 'cancelado')
    .select('id');
  if (error) return { error: error.message };
  if (!data?.length) return { error: 'Solo se pueden eliminar pedidos cancelados.' };

  redirect('/admin');
}

export async function saveAdminNotes(formData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('orderId'));
  if (!UUID_RE.test(id)) return;
  const notes = String(formData.get('admin_notes') ?? '').slice(0, 2000);
  await supabase.from('orders').update({ admin_notes: notes || null }).eq('id', id);
  refresh();
}

// ---------- Productos ----------
export async function saveProduct(prevState, formData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const isNew = !UUID_RE.test(id);

  const name = String(formData.get('name') ?? '').trim();
  const type = String(formData.get('type') ?? 'cafe');
  if (name.length < 2) return { error: 'El nombre es obligatorio.' };
  if (!['cafe', 'drip_bag'].includes(type)) return { error: 'Tipo inválido.' };

  const product = {
    name,
    type,
    slug: slugify(formData.get('slug') || name),
    origin: String(formData.get('origin') ?? '').trim() || null,
    tasting_notes: String(formData.get('tasting_notes') ?? '').trim() || null,
    process: String(formData.get('process') ?? '').trim() || null,
    variety: String(formData.get('variety') ?? '').trim() || null,
    description: String(formData.get('description') ?? '').trim() || null,
    image_url: String(formData.get('image_url') ?? '').trim() || null,
    sort_order: toInt(formData.get('sort_order')),
    active: formData.get('active') === 'on',
  };
  if (!product.slug) return { error: 'No se pudo generar el slug.' };

  // Variantes enviadas como JSON desde el editor.
  let variants;
  try {
    variants = JSON.parse(String(formData.get('variants') ?? '[]'));
  } catch {
    return { error: 'Formato de variantes inválido.' };
  }
  variants = variants
    .map((v, i) => ({
      id: UUID_RE.test(v.id ?? '') ? v.id : undefined,
      label: String(v.label ?? '').trim(),
      price: toInt(v.price),
      unit_cost: toInt(v.unit_cost, { allowNull: true }),
      stock: toInt(v.stock),
      active: Boolean(v.active),
      sort_order: i + 1,
      _delete: Boolean(v._delete),
    }))
    .filter((v) => v.label || v.id);
  if (variants.some((v) => !v._delete && !v.label)) return { error: 'Cada formato necesita un nombre (ej. 250g).' };
  if (!variants.some((v) => !v._delete)) return { error: 'Agrega al menos un formato con precio.' };

  let productId = id;
  if (isNew) {
    const { data, error } = await supabase.from('products').insert(product).select('id').single();
    if (error) return { error: error.code === '23505' ? 'Ya existe un producto con ese slug.' : error.message };
    productId = data.id;
  } else {
    const { error } = await supabase.from('products').update(product).eq('id', productId);
    if (error) return { error: error.code === '23505' ? 'Ya existe un producto con ese slug.' : error.message };
  }

  for (const v of variants) {
    const { id: variantId, _delete, ...fields } = v;
    if (variantId && _delete) {
      // Si tiene ventas asociadas, la FK pone variant_id en null: el historial se conserva por snapshot.
      const { error } = await supabase.from('product_variants').delete().eq('id', variantId);
      if (error) return { error: error.message };
    } else if (variantId) {
      const { error } = await supabase.from('product_variants').update(fields).eq('id', variantId);
      if (error) return { error: error.message };
    } else if (!_delete) {
      const { error } = await supabase.from('product_variants').insert({ ...fields, product_id: productId });
      if (error) return { error: error.message };
    }
  }

  updateTag('products');
  // Redirige para recargar el formulario con los IDs reales de las variantes nuevas.
  redirect(`/admin/productos/${productId}?guardado=1`);
}

// ---------- Recetas ----------
// Las listas (utensilios, pasos, recomendaciones) se escriben una por línea.
function lines(value, max = 20) {
  return String(value ?? '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(\d+[.)]|[-•*])\s+/, '').trim()) // quita "1. ", "- ", "• "
    .filter(Boolean)
    .slice(0, max)
    .map((l) => l.slice(0, 600));
}

export async function saveRecipe(prevState, formData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const isNew = !UUID_RE.test(id);
  const text = (key, max = 200) => String(formData.get(key) ?? '').trim().slice(0, max) || null;

  const name = text('name', 80);
  if (!name || name.length < 2) return { error: 'El nombre es obligatorio.' };

  const videoUrl = text('video_url', 500);
  if (videoUrl && !isValidVideoUrl(videoUrl)) {
    return { error: 'El link del video debe ser una URL completa que empiece con https://' };
  }

  const recipe = {
    name,
    slug: slugify(formData.get('slug') || name),
    summary: text('summary', 200),
    intro: text('intro', 2000),
    image_url: text('image_url', 500),
    video_url: videoUrl,
    ratio: text('ratio', 80),
    grind: text('grind', 80),
    brew_time: text('brew_time', 80),
    water_temp: text('water_temp', 80),
    equipment: lines(formData.get('equipment')),
    steps: lines(formData.get('steps')),
    serving_tips: lines(formData.get('serving_tips')),
    sort_order: toInt(formData.get('sort_order')),
    active: formData.get('active') === 'on',
  };
  if (!recipe.slug) return { error: 'No se pudo generar el slug.' };

  const query = isNew
    ? supabase.from('recipes').insert(recipe).select('id').single()
    : supabase.from('recipes').update(recipe).eq('id', id).select('id').single();
  const { data, error } = await query;
  if (error) return { error: error.code === '23505' ? 'Ya existe una receta con ese slug.' : error.message };

  updateTag('recipes');
  redirect(`/admin/recetas/${data.id}?guardado=1`);
}

// ---------- Configuración ----------
export async function saveSettings(prevState, formData) {
  const { supabase } = await requireAdmin();
  const text = (key) => String(formData.get(key) ?? '').trim().slice(0, 200);
  const whatsapp = text('whatsapp_number').replace(/\D/g, '');
  if (whatsapp.length < 8) return { error: 'Ingresa un número de WhatsApp válido con código de país (ej. 56912345678).' };

  const { error } = await supabase
    .from('store_settings')
    .update({
      whatsapp_number: whatsapp,
      bank_name: text('bank_name'),
      account_type: text('account_type'),
      account_number: text('account_number'),
      rut: text('rut'),
      holder: text('holder'),
      transfer_email: text('transfer_email'),
      pickup_address: text('pickup_address'),
      shipping_cost: toInt(formData.get('shipping_cost')),
    })
    .eq('id', 1);
  if (error) return { error: error.message };

  updateTag('settings');
  return { ok: true, message: 'Configuración guardada.' };
}
