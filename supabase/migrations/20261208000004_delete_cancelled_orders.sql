-- Permite al encargado eliminar definitivamente pedidos CANCELADOS
-- (el stock ya fue devuelto al cancelar). Los ítems se borran en cascada.
create policy "orders: admin elimina cancelados" on public.orders
  for delete to authenticated
  using ((select public.is_admin()) and status = 'cancelado');

grant delete on public.orders to authenticated;
