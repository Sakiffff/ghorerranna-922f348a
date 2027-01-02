create or replace function public.gr_admin() returns boolean language sql stable as $$ select lower(coalesce(auth.jwt()->>'email',''))='officialshadmanmohammadsakif@gmail.com' $$;
create table public.gr_users(id uuid primary key references auth.users on delete cascade,email text,answers jsonb,paid_at timestamptz,created_at timestamptz default now());
create table public.gr_meals(id bigint generated always as identity primary key,day int not null,title text not null,img text,why text,contains text[] default '{}',kcal int,protein int,carbs int,fat int);
alter table public.gr_users enable row level security; alter table public.gr_meals enable row level security;
grant select,insert,update on public.gr_users to authenticated; grant select,insert,update,delete on public.gr_meals to authenticated;
create policy u on public.gr_users for all to authenticated using(id=auth.uid() or public.gr_admin()) with check(id=auth.uid() or public.gr_admin());
create policy mr on public.gr_meals for select to authenticated using(true);
create policy mw on public.gr_meals for all to authenticated using(public.gr_admin()) with check(public.gr_admin());
-- only admin can mark someone as paid; email always comes from the login
create or replace function public.gr_guard() returns trigger language plpgsql as $$ begin
 if not public.gr_admin() then new.email:=auth.jwt()->>'email';
  if tg_op='INSERT' then new.paid_at:=null; else new.paid_at:=old.paid_at; end if; end if; return new; end $$;
create trigger gr_guard before insert or update on public.gr_users for each row execute function public.gr_guard();
