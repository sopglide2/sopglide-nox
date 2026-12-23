-- Nox se muda al proyecto jarvis-mesas (para no pagar un tercer proyecto).
-- Convive con Jarvis pero aparte: todo lleva "nox_" y su propio esquema nox_priv.
-- Tener cuenta en Jarvis NO da acceso a Nox (y al revés): Nox solo mira nox_miembros.
-- Los cierres de PayPos llegan por la Edge Function "nox-cierres" del proyecto de PayPos.

create table public.nox_miembros (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  nombre text,
  rol text not null default 'parte' check (rol in ('admin', 'parte')),
  partes text[] not null default '{}',
  creado_en timestamptz not null default now()
);

create table public.nox_datos (
  llave text primary key check (llave ~ '^nox-[a-z]+(-[0-9]{4}-[0-9]{2}-[0-9]{2})?$'),
  datos jsonb not null,
  actualizado_en timestamptz not null default now(),
  actualizado_por uuid default auth.uid()
);

create schema if not exists nox_priv;
revoke all on schema nox_priv from public, anon;
grant usage on schema nox_priv to authenticated;

create function nox_priv.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.nox_miembros m where m.usuario_id = auth.uid() and m.rol = 'admin')
$$;

create function nox_priv.puede(p_parte text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.nox_miembros m
                 where m.usuario_id = auth.uid() and (m.rol = 'admin' or p_parte = any (m.partes)))
$$;

create function nox_priv.parte_de(p_llave text) returns text
language sql immutable set search_path = '' as $$
  select split_part(p_llave, '-', 2)
$$;

revoke all on function nox_priv.es_admin(), nox_priv.puede(text), nox_priv.parte_de(text) from public, anon;
grant execute on function nox_priv.es_admin(), nox_priv.puede(text), nox_priv.parte_de(text) to authenticated;

create function nox_priv.sellar() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.actualizado_en := now();
  new.actualizado_por := auth.uid();
  return new;
end $$;

create trigger nox_datos_sellar before insert or update on public.nox_datos
for each row execute function nox_priv.sellar();

alter table public.nox_miembros enable row level security;
alter table public.nox_datos enable row level security;

create policy "nox miembros: ver el propio o admin" on public.nox_miembros
  for select to authenticated
  using (usuario_id = (select auth.uid()) or (select nox_priv.es_admin()));
create policy "nox miembros: admin agrega" on public.nox_miembros
  for insert to authenticated with check ((select nox_priv.es_admin()));
create policy "nox miembros: admin cambia" on public.nox_miembros
  for update to authenticated using ((select nox_priv.es_admin())) with check ((select nox_priv.es_admin()));
create policy "nox miembros: admin quita" on public.nox_miembros
  for delete to authenticated using ((select nox_priv.es_admin()));

create policy "nox datos: ver su parte" on public.nox_datos
  for select to authenticated using (nox_priv.puede(nox_priv.parte_de(llave)));
create policy "nox datos: guardar su parte" on public.nox_datos
  for insert to authenticated with check (nox_priv.puede(nox_priv.parte_de(llave)));
create policy "nox datos: cambiar su parte" on public.nox_datos
  for update to authenticated
  using (nox_priv.puede(nox_priv.parte_de(llave)))
  with check (nox_priv.puede(nox_priv.parte_de(llave)));
create policy "nox datos: borrar solo admin" on public.nox_datos
  for delete to authenticated using ((select nox_priv.es_admin()));

revoke all on public.nox_miembros, public.nox_datos from anon;
grant select, insert, update, delete on public.nox_miembros, public.nox_datos to authenticated;

create function public.nox_mi_acceso() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when m.rol = 'admin' then jsonb_build_object('rol', 'admin')
              else jsonb_build_object('rol', m.rol, 'partes', to_jsonb(m.partes)) end
  from public.nox_miembros m where m.usuario_id = auth.uid()
$$;

revoke all on function public.nox_mi_acceso() from public, anon;
grant execute on function public.nox_mi_acceso() to authenticated;
