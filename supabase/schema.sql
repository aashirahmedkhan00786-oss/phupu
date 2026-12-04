-- Run this whole file in Supabase > SQL Editor
create table categories(id uuid primary key default gen_random_uuid(), name text unique not null);
create table products(
 id uuid primary key default gen_random_uuid(), name text not null, description text default '',
 price numeric not null check(price>=0), sale_price numeric check(sale_price>=0),
 category_id uuid references categories on delete set null, images text[] default '{}',
 stock int not null default 0, featured bool default false, published bool default true,
 created_at timestamptz default now());
create table orders(
 id uuid primary key default gen_random_uuid(), name text not null, phone text not null, whatsapp text,
 city text not null, address text not null, notes text, items jsonb not null, total numeric not null,
 payment text default 'COD',
 status text not null default 'Pending' check(status in ('Pending','Confirmed','Processing','Shipped','Delivered','Cancelled')),
 created_at timestamptz default now());
create table admins(user_id uuid primary key references auth.users on delete cascade);

create function is_admin() returns bool language sql security definer stable set search_path=public as
$$ select exists(select 1 from admins where user_id=auth.uid()) $$;
grant execute on function is_admin to anon, authenticated;

alter table categories enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table admins enable row level security; -- no policies: nobody can read/write it through the API

create policy "cat read" on categories for select using(true);
create policy "cat admin" on categories for all using(is_admin()) with check(is_admin());
create policy "prod read" on products for select using(published or is_admin());
create policy "prod admin" on products for all using(is_admin()) with check(is_admin());
create policy "orders admin read" on orders for select using(is_admin());
create policy "orders admin update" on orders for update using(is_admin()) with check(is_admin());
create policy "orders admin delete" on orders for delete using(is_admin());
-- customers have NO insert policy: they can only order through place_order(), which re-prices server-side

create function place_order(c jsonb, cart jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare new_id uuid; its jsonb:='[]'; t numeric:=0; r record; p products;
begin
 if coalesce(c->>'name','')='' or coalesce(c->>'phone','')='' or coalesce(c->>'city','')='' or coalesce(c->>'address','')=''
 then raise exception 'Please fill in name, phone, city and address'; end if;
 for r in select * from jsonb_to_recordset(cart) as x(id uuid, qty int) loop
  select * into p from products where products.id=r.id and published;
  if not found or r.qty<1 or p.stock<r.qty then raise exception 'An item in your cart is no longer available in that quantity'; end if;
  its := its || jsonb_build_object('id',p.id,'name',p.name,'qty',r.qty,'price',coalesce(p.sale_price,p.price));
  t := t + coalesce(p.sale_price,p.price)*r.qty;
  update products set stock=stock-r.qty where products.id=p.id;
 end loop;
 if jsonb_array_length(its)=0 then raise exception 'Your cart is empty'; end if;
 insert into orders(name,phone,whatsapp,city,address,notes,items,total)
 values(c->>'name',c->>'phone',nullif(c->>'whatsapp',''),c->>'city',c->>'address',nullif(c->>'notes',''),its,t) returning id into new_id;
 return new_id;
end $$;
grant execute on function place_order to anon, authenticated;

alter publication supabase_realtime add table orders;

insert into storage.buckets(id,name,public) values('products','products',true);
create policy "img read" on storage.objects for select using(bucket_id='products');
create policy "img admin write" on storage.objects for insert with check(bucket_id='products' and is_admin());
create policy "img admin update" on storage.objects for update using(bucket_id='products' and is_admin());
create policy "img admin delete" on storage.objects for delete using(bucket_id='products' and is_admin());

insert into categories(name) values('Fashion'),('Beauty'),('Accessories'),('Watches'),('Bags'),('Shoes'),('New Arrivals'),('Best Sellers');

-- AFTER you create your admin user (Authentication > Users > Add user), run this with YOUR email:
-- insert into admins(user_id) select id from auth.users where email='you@example.com';
