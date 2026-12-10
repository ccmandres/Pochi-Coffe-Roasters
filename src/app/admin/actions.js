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
// El login corre en el servidor: guarda la cookie de sesión y redirige en la
// misma respuesta, así el panel se renderiza ya con la sesión (antes, el login
// en el navegador + router.replace podía quedar cargando con la caché del router).
export async function signIn(prevState, formData) {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (!email || !password) return { error: 'Ingresa tu correo y contraseña.', email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data?.user) return { error: 'Correo o contraseña incorrectos.', email };

  const { data: isAdmin } = await supabase.rpc('is_admin');
  if (!isAdmin) {
    await supabase.auth.signOut();
    return { error: 'Tu cuenta no tiene permisos de encargado.', email };
  }

  redirect('/admin');
}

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
  if (!['cafe', 'drip_bag', 'pack'].includes(type)) return { error: 'Tipo inválido.' };
  const promotionId = String(formData.get('promotion_id') ?? '');

  const product = {
    name,
    type,
    // Producto exclusivo de una campaña: solo se ve y se vende mientras la campaña está vigente.
    promotion_id: UUID_RE.test(promotionId) ? promotionId : null,
    slug: slugify(formData.get('slug') || name),
    origin: String(formData.get('origin') ?? '').trim() || null,
    tasting_notes: String(formData.get('tasting_notes') ?? '').trim() || null,
    process: String(formData.get('process') ?? '').trim() || null,
    variety: String(formData.get('variety') ?? '').trim() || null,
    description: String(formData.get('description') ?? '').trim() || null,
    ...readImages(formData),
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
    ...readImages(formData),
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

// Imágenes del formulario (inputs `images` en orden): la primera es la portada, el resto la galería.
function readImages(formData) {
  const urls = [
    ...new Set(
      formData
        .getAll('images')
        .map((v) => String(v).trim())
        .filter((v) => /^https?:\/\//i.test(v) && v.length <= 500)
    ),
  ].slice(0, 12);
  return { image_url: urls[0] ?? null, gallery: urls.slice(1) };
}

// ---------- Promociones ----------
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function savePromotion(prevState, formData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const isNew = !UUID_RE.test(id);
  const text = (key, max = 200) => String(formData.get(key) ?? '').trim().slice(0, max) || null;

  const name = text('name', 80);
  if (!name || name.length < 2) return { error: 'El nombre es obligatorio (ej. Navidad 2026).' };

  const startDate = String(formData.get('start_date') ?? '');
  const endDate = String(formData.get('end_date') ?? '');
  if (!DATE_RE.test(startDate) || !DATE_RE.test(endDate)) return { error: 'Indica la fecha de inicio y de término.' };
  if (endDate < startDate) return { error: 'La fecha de término debe ser igual o posterior a la de inicio.' };

  const color = String(formData.get('accent_color') ?? '');
  const scope = String(formData.get('discount_scope') ?? 'none');
  if (!['none', 'all', 'selected'].includes(scope)) return { error: 'Alcance del descuento inválido.' };
  const percent = scope === 'none' ? null : toInt(formData.get('discount_percent'), { allowNull: true });
  if (scope !== 'none' && (!percent || percent < 1 || percent > 90)) {
    return { error: 'El descuento debe estar entre 1% y 90%.' };
  }
  const productIds = scope === 'selected' ? formData.getAll('product_ids').map(String).filter((v) => UUID_RE.test(v)) : [];
  if (scope === 'selected' && productIds.length === 0) return { error: 'Selecciona al menos un producto con descuento.' };

  const promotion = {
    name,
    slug: slugify(formData.get('slug') || name),
    badge_label: text('badge_label', 30),
    headline: text('headline', 120),
    description: text('description', 400),
    ...readImages(formData),
    accent_color: /^#[0-9a-f]{6}$/i.test(color) ? color : '#B91C1C',
    // Fechas en hora de Chile: desde las 00:00 del inicio hasta las 23:59 del término.
    starts_at: `${startDate} 00:00:00 America/Santiago`,
    ends_at: `${endDate} 23:59:59 America/Santiago`,
    discount_scope: scope,
    discount_percent: percent,
    free_shipping_min: formData.get('free_shipping') === 'on' ? toInt(formData.get('free_shipping_min')) : null,
    shipping_notice: text('shipping_notice', 160),
    sort_order: toInt(formData.get('sort_order')),
    active: formData.get('active') === 'on',
  };
  if (!promotion.slug) return { error: 'No se pudo generar el slug.' };

  const query = isNew
    ? supabase.from('promotions').insert(promotion).select('id').single()
    : supabase.from('promotions').update(promotion).eq('id', id).select('id').single();
  const { data, error } = await query;
  if (error) return { error: error.code === '23505' ? 'Ya existe una promoción con ese slug.' : error.message };

  // Productos con descuento (solo para alcance "seleccionados")
  const { error: delError } = await supabase.from('promotion_products').delete().eq('promotion_id', data.id);
  if (delError) return { error: delError.message };
  if (productIds.length) {
    const { error: insError } = await supabase
      .from('promotion_products')
      .insert(productIds.map((product_id) => ({ promotion_id: data.id, product_id })));
    if (insError) return { error: insError.message };
  }

  updateTag('promotions');
  redirect(`/admin/promociones/${data.id}?guardado=1`);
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
