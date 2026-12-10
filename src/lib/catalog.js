import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/public';
import { applyPromotions } from '@/lib/promotions';

const PRODUCT_FIELDS =
  'id, slug, type, name, origin, tasting_notes, process, variety, description, image_url, gallery, sort_order, promotion_id, ' +
  'product_variants (id, label, price, stock, active, sort_order)';

function normalize(product, promotions) {
  const variants = (product.product_variants ?? [])
    .filter((v) => v.active)
    .sort((a, b) => a.sort_order - b.sort_order);
  const { product_variants, ...rest } = product;
  return applyPromotions({ ...rest, variants }, promotions);
}

// ---------- Promociones ----------
// RLS solo entrega las campañas vigentes (activas y dentro de sus fechas).
// Vida corta para que se activen/desactiven a tiempo según sus fechas.
export async function getCurrentPromotions() {
  'use cache';
  cacheLife('minutes');
  cacheTag('promotions');

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('promotions')
    .select(
      'id, slug, name, badge_label, headline, description, image_url, gallery, accent_color, starts_at, ends_at, ' +
        'discount_percent, discount_scope, free_shipping_min, shipping_notice, sort_order, promotion_products (product_id)'
    )
    .order('sort_order', { ascending: true });
  if (error) throw new Error(`No se pudieron cargar las promociones: ${error.message}`);
  return data.map(({ promotion_products, ...p }) => ({
    ...p,
    product_ids: (promotion_products ?? []).map((pp) => pp.product_id),
  }));
}

// Catálogo público. El stock cambia con cada pedido, por eso vida corta
// y además se invalida con el tag 'products' al crear pedidos o editar productos.
// Los precios ya vienen con el descuento de la campaña vigente (variant.price) y
// el precio normal en variant.list_price.
export async function getProducts(type) {
  'use cache';
  cacheLife('minutes');
  cacheTag('products');
  cacheTag('promotions');

  const promotions = await getCurrentPromotions();
  const supabase = createPublicClient();
  let query = supabase
    .from('products')
    .select(PRODUCT_FIELDS)
    .eq('active', true)
    .order('sort_order', { ascending: true });
  if (type) query = query.eq('type', type);

  const { data, error } = await query;
  if (error) throw new Error(`No se pudo cargar el catálogo: ${error.message}`);
  return data.map((p) => normalize(p, promotions)).filter((p) => p.variants.length > 0);
}

export async function getProductBySlug(slug) {
  'use cache';
  cacheLife('minutes');
  cacheTag('products');
  cacheTag('promotions');

  const promotions = await getCurrentPromotions();
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_FIELDS)
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle();
  if (error) throw new Error(`No se pudo cargar el producto: ${error.message}`);
  return data ? normalize(data, promotions) : null;
}

export async function getProductSlugs() {
  'use cache';
  cacheLife('hours');
  cacheTag('products');
  cacheTag('promotions');

  const supabase = createPublicClient();
  const { data, error } = await supabase.from('products').select('slug').eq('active', true);
  if (error) throw new Error(error.message);
  return data.map((p) => p.slug);
}

// ---------- Recetas ----------
const RECIPE_CARD_FIELDS = 'id, slug, name, summary, image_url, gallery, ratio, grind, video_url, sort_order';

export async function getRecipes() {
  'use cache';
  cacheLife('hours');
  cacheTag('recipes');

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('recipes')
    .select(RECIPE_CARD_FIELDS)
    .eq('active', true)
    .order('sort_order', { ascending: true });
  if (error) throw new Error(`No se pudieron cargar las recetas: ${error.message}`);
  return data;
}

export async function getRecipeBySlug(slug) {
  'use cache';
  cacheLife('hours');
  cacheTag('recipes');

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('recipes')
    .select('*')
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle();
  if (error) throw new Error(`No se pudo cargar la receta: ${error.message}`);
  return data;
}

export async function getRecipeSlugs() {
  'use cache';
  cacheLife('hours');
  cacheTag('recipes');

  const supabase = createPublicClient();
  const { data, error } = await supabase.from('recipes').select('slug').eq('active', true);
  if (error) throw new Error(error.message);
  return data.map((r) => r.slug);
}

export async function getSettings() {
  'use cache';
  cacheLife('hours');
  cacheTag('settings');

  const supabase = createPublicClient();
  const { data, error } = await supabase.from('store_settings').select('*').eq('id', 1).single();
  if (error) throw new Error(`No se pudo cargar la configuración: ${error.message}`);
  return data;
}
