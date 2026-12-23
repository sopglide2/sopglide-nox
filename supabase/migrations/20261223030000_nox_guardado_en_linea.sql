-- Sopglide Nox: guardado en línea + cierres de caja de PayPos Pacha Sunset.
-- Va en el MISMO proyecto de Supabase que PayPos Pacha (SopScan), así Nox
-- puede leer pos_cierres_centralizados sin tocar el código de PayPos.
-- No cambia ninguna tabla ni función de PayPos: solo agrega cosas "nox_".

-- 1) Quién entra a Nox -----------------------------------------------------
-- Admin = los administradores de PayPos (pos_administradores) o rol 'admin' aquí.
-- 'parte' = solo las partes de su lista (mesas, caja, producto, pagos, precios).
create table public.nox_miembros (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  nombre text,
  rol text not null default 'parte' check (rol in ('admin', 'parte')),
  partes text[] not null default '{}',
  creado_en timestamptz not null default now()
);

-- 2) Datos de Nox: una fila por llave (nox-mesas-2026-12-19, nox-precios…) ----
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
  select exists (select 1 from public.pos_administradores a where a.usuario_id = auth.uid())
      or exists (select 1 from public.nox_miembros m where m.usuario_id = auth.uid() and m.rol = 'admin')
$$;

-- ¿Puede tocar esta parte? (la parte sale de la llave: nox-<parte>-<fecha>)
create function nox_priv.puede(p_parte text) returns boolean
language sql stable security definer set search_path = '' as $$
  select nox_priv.es_admin()
      or exists (select 1 from public.nox_miembros m
                 where m.usuario_id = auth.uid() and p_parte = any (m.partes))
$$;

create function nox_priv.parte_de(p_llave text) returns text
language sql immutable set search_path = '' as $$
  select split_part(p_llave, '-', 2)
$$;

revoke all on function nox_priv.es_admin(), nox_priv.puede(text), nox_priv.parte_de(text) from public, anon;
grant execute on function nox_priv.es_admin(), nox_priv.puede(text), nox_priv.parte_de(text) to authenticated;

-- Al cambiar un dato se anota cuándo y quién.
create function nox_priv.sellar() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.actualizado_en := now();
  new.actualizado_por := auth.uid();
  return new;
end $$;

create trigger nox_datos_sellar before insert or update on public.nox_datos
for each row execute function nox_priv.sellar();

-- 3) RLS: sin sesión no se ve nada; cada quien solo su parte ----------------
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

-- 4) Qué ve la persona al entrar ---------------------------------------------
create function public.nox_mi_acceso() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case
    when nox_priv.es_admin() then jsonb_build_object('rol', 'admin')
    else (select jsonb_build_object('rol', m.rol, 'partes', to_jsonb(m.partes))
          from public.nox_miembros m where m.usuario_id = auth.uid())
  end
$$;

-- 5) Cierres de PayPos de un sábado -------------------------------------------
-- La noche del sábado termina en la madrugada del domingo: se toman los cierres
-- desde el sábado 12:00 hasta el domingo 14:00 (hora de Bolivia).
create function public.nox_caja_paypos(p_fecha date)
returns table (cerrado_en timestamptz, detalle jsonb)
language sql stable security definer set search_path = '' as $$
  select c.cerrado_en, coalesce(c.detalle, c.resumen -> 'detalle')
  from public.pos_cierres_centralizados c
  where nox_priv.puede('caja')
    and c.cerrado_en >= (p_fecha + time '12:00') at time zone 'America/La_Paz'
    and c.cerrado_en <  ((p_fecha + 1) + time '14:00') at time zone 'America/La_Paz'
  order by c.cerrado_en
$$;

revoke all on function public.nox_mi_acceso(), public.nox_caja_paypos(date) from public, anon;
grant execute on function public.nox_mi_acceso(), public.nox_caja_paypos(date) to authenticated;
