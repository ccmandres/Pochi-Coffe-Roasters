import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/public';

const PRODUCT_FIELDS =
  'id, slug, type, name, origin, tasting_notes, process, variety, description, image_url, sort_order, ' +
  'product_variants (id, label, price, stock, active, sort_order)';

function normalize(product) {
  const variants = (product.product_variants ?? [])
    .filter((v) => v.active)
    .sort((a, b) => a.sort_order - b.sort_order);
  const { product_variants, ...rest } = product;
  return { ...rest, variants };
}

// Catálogo público. El stock cambia con cada pedido, por eso vida corta
// y además se invalida con el tag 'products' al crear pedidos o editar productos.
export async function getProducts(type) {
  'use cache';
  cacheLife('minutes');
  cacheTag('products');

  const supabase = createPublicClient();
  let query = supabase
    .from('products')
    .select(PRODUCT_FIELDS)
    .eq('active', true)
    .order('sort_order', { ascending: true });
  if (type) query = query.eq('type', type);

  const { data, error } = await query;
  if (error) throw new Error(`No se pudo cargar el catálogo: ${error.message}`);
  return data.map(normalize).filter((p) => p.variants.length > 0);
}

export async function getProductBySlug(slug) {
  'use cache';
  cacheLife('minutes');
  cacheTag('products');

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_FIELDS)
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle();
  if (error) throw new Error(`No se pudo cargar el producto: ${error.message}`);
  return data ? normalize(data) : null;
}

export async function getProductSlugs() {
  'use cache';
  cacheLife('hours');
  cacheTag('products');

  const supabase = createPublicClient();
  const { data, error } = await supabase.from('products').select('slug').eq('active', true);
  if (error) throw new Error(error.message);
  return data.map((p) => p.slug);
}

// ---------- Recetas ----------
const RECIPE_CARD_FIELDS = 'id, slug, name, summary, image_url, ratio, grind, video_url, sort_order';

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
