-- Nuevo tipo de producto para packs / regalos de temporada.
-- (Va en su propia migración: un valor nuevo de enum no se puede usar en la misma transacción.)
alter type public.product_type add value if not exists 'pack';
