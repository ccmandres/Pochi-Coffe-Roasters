-- Galerías de imágenes: image_url sigue siendo la portada; gallery guarda las imágenes adicionales (en orden).
alter table public.products   add column if not exists gallery text[] not null default '{}';
alter table public.recipes    add column if not exists gallery text[] not null default '{}';
alter table public.promotions add column if not exists gallery text[] not null default '{}';

alter table public.products   add constraint products_gallery_max   check (cardinality(gallery) <= 11);
alter table public.recipes    add constraint recipes_gallery_max    check (cardinality(gallery) <= 11);
alter table public.promotions add constraint promotions_gallery_max check (cardinality(gallery) <= 11);
