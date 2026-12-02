-- Error Automotive: Atomic Stock Deduction When Admin Marks Order PAID
-- Deducts products.stock_count only when payment_status becomes 'PAID' (and restores if reverted to 'PENDING')

create or replace function public.handle_order_stock_on_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_delta_sign integer := 0;
  v_line record;
  v_prod record;
  v_new_stock integer;
begin
  if (tg_op = 'INSERT' and new.payment_status = 'PAID')
     or (tg_op = 'UPDATE' and old.payment_status is distinct from 'PAID' and new.payment_status = 'PAID') then
    v_delta_sign := -1;
  elsif (tg_op = 'UPDATE' and old.payment_status = 'PAID' and new.payment_status is distinct from 'PAID') then
    v_delta_sign := 1;
  else
    return new;
  end if;

  for v_line in
    select
      case
        when coalesce(elem ->> 'productId', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          then (elem ->> 'productId')::uuid
        else null
      end as pid,
      coalesce(elem ->> 'sku', '') as psku,
      sum(greatest(0, coalesce((elem ->> 'qty')::integer, 0)))::integer as total_qty
    from jsonb_array_elements(coalesce(new.items, '[]'::jsonb)) as elem
    group by 1, 2
  loop
    if v_line.total_qty <= 0 then
      continue;
    end if;

    select p.id, p.name, p.stock_count
    into v_prod
    from public.products p
    where (v_line.pid is not null and p.id = v_line.pid)
       or (v_line.psku <> '' and p.sku = v_line.psku)
    order by (v_line.pid is not null and p.id = v_line.pid) desc
    limit 1
    for update;

    if not found then
      continue;
    end if;

    if v_delta_sign = -1 then
      if v_prod.stock_count < v_line.total_qty then
        raise exception 'Not enough stock for % (% left, % requested)',
          v_prod.name, v_prod.stock_count, v_line.total_qty;
      end if;
      v_new_stock := v_prod.stock_count - v_line.total_qty;
    else
      v_new_stock := v_prod.stock_count + v_line.total_qty;
    end if;

    update public.products
    set
      stock_count = v_new_stock,
      in_stock = (v_new_stock > 0),
      updated_at = now()
    where id = v_prod.id;
  end loop;

  return new;
end;
$$;

drop trigger if exists on_order_payment_status_stock on public.orders;
create trigger on_order_payment_status_stock
  after insert or update of payment_status on public.orders
  for each row execute function public.handle_order_stock_on_payment();
