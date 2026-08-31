-- 1) daily_meal_orders: only admins may change payment verification / price fields
create or replace function public.dmo_guard_payment_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then
    new.payment_status := old.payment_status;
    new.payment_verified_at := old.payment_verified_at;
    new.payment_verified_by := old.payment_verified_by;
    new.price_total := old.price_total;
    new.released_at := old.released_at;
  end if;
  return new;
end;
$$;

drop trigger if exists dmo_guard_payment_fields_trg on public.daily_meal_orders;
create trigger dmo_guard_payment_fields_trg
before update on public.daily_meal_orders
for each row execute function public.dmo_guard_payment_fields();

drop policy if exists "dmo_customer_update" on public.daily_meal_orders;
create policy "dmo_customer_update"
on public.daily_meal_orders
for update
to authenticated
using (
  auth.uid() = customer_id
  or public.owns_chef(chef_id, auth.uid())
  or public.has_role(auth.uid(), 'admin'::app_role)
)
with check (
  public.has_role(auth.uid(), 'admin'::app_role)
  or (
    (auth.uid() = customer_id or public.owns_chef(chef_id, auth.uid()))
    and payment_status is not distinct from (select d.payment_status from public.daily_meal_orders d where d.id = daily_meal_orders.id)
    and payment_verified_at is not distinct from (select d.payment_verified_at from public.daily_meal_orders d where d.id = daily_meal_orders.id)
    and payment_verified_by is not distinct from (select d.payment_verified_by from public.daily_meal_orders d where d.id = daily_meal_orders.id)
    and price_total is not distinct from (select d.price_total from public.daily_meal_orders d where d.id = daily_meal_orders.id)
  )
);

-- 2) order_groups: chefs/riders cannot touch financials or the delivery OTP
create or replace function public.order_groups_guard_financials()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then
    new.subtotal := old.subtotal;
    new.chef_earning := old.chef_earning;
    new.rider_earning := old.rider_earning;
    new.delivery_otp := old.delivery_otp;
    new.order_id := old.order_id;
    new.chef_id := old.chef_id;
  end if;
  return new;
end;
$$;

drop trigger if exists order_groups_guard_financials_trg on public.order_groups;
create trigger order_groups_guard_financials_trg
before update on public.order_groups
for each row execute function public.order_groups_guard_financials();

drop policy if exists "Chefs update status of own groups" on public.order_groups;
create policy "Chefs update status of own groups"
on public.order_groups
for update
to authenticated
using (
  exists (select 1 from public.chefs c where c.id = order_groups.chef_id and c.user_id = auth.uid())
)
with check (
  exists (select 1 from public.chefs c where c.id = order_groups.chef_id and c.user_id = auth.uid())
  and subtotal is not distinct from (select g.subtotal from public.order_groups g where g.id = order_groups.id)
  and chef_earning is not distinct from (select g.chef_earning from public.order_groups g where g.id = order_groups.id)
  and rider_earning is not distinct from (select g.rider_earning from public.order_groups g where g.id = order_groups.id)
  and delivery_otp is not distinct from (select g.delivery_otp from public.order_groups g where g.id = order_groups.id)
);

drop policy if exists "Riders update own assigned or claim free" on public.order_groups;
create policy "Riders update own assigned or claim free"
on public.order_groups
for update
to authenticated
using (
  public.has_role(auth.uid(), 'rider'::app_role)
  and public.rider_can_access_group(id, auth.uid())
)
with check (
  public.has_role(auth.uid(), 'rider'::app_role)
  and public.rider_can_access_group(id, auth.uid())
  and subtotal is not distinct from (select g.subtotal from public.order_groups g where g.id = order_groups.id)
  and chef_earning is not distinct from (select g.chef_earning from public.order_groups g where g.id = order_groups.id)
  and rider_earning is not distinct from (select g.rider_earning from public.order_groups g where g.id = order_groups.id)
  and delivery_otp is not distinct from (select g.delivery_otp from public.order_groups g where g.id = order_groups.id)
);

-- 3) order_items: price always comes from the dish, never from the client
create or replace function public.order_items_enforce_dish_price()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  d_price integer;
  d_name text;
begin
  if new.dish_id is not null then
    select price, name into d_price, d_name from public.dishes where id = new.dish_id;
    if d_price is not null then
      new.price := d_price;
      new.dish_name := coalesce(d_name, new.dish_name);
    end if;
  end if;
  if new.qty is null or new.qty < 1 then
    new.qty := 1;
  end if;
  return new;
end;
$$;

drop trigger if exists order_items_enforce_dish_price_trg on public.order_items;
create trigger order_items_enforce_dish_price_trg
before insert or update on public.order_items
for each row execute function public.order_items_enforce_dish_price();