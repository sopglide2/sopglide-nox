-- Nox: solo entran las cuentas de nox_miembros (el dueño pidió solo él y la administradora).
-- Ser admin en PayPos ya no da acceso a Nox; en PayPos no cambia nada.
-- Las cuentas se agregan aparte (insert en nox_miembros), no van en el repo.
create or replace function nox_priv.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.nox_miembros m where m.usuario_id = auth.uid() and m.rol = 'admin')
$$;
