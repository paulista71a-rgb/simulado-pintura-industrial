-- ============================================================
-- Simulado de Pintura Industrial — estrutura do banco (Supabase)
-- Rode este arquivo inteiro no SQL Editor do Supabase (uma vez).
-- ============================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'revoked')),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Verifica se o usuário logado é administrador.
-- SECURITY DEFINER evita recursão nas políticas de RLS.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

-- Cada usuário enxerga o próprio perfil; o administrador enxerga todos.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

-- Somente o administrador pode alterar status/is_admin de qualquer perfil.
-- (Usuário comum NÃO consegue se aprovar sozinho.)
drop policy if exists "profiles_update_admin_only" on public.profiles;
create policy "profiles_update_admin_only"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Somente o administrador pode excluir perfis.
drop policy if exists "profiles_delete_admin_only" on public.profiles;
create policy "profiles_delete_admin_only"
  on public.profiles for delete
  to authenticated
  using (public.is_admin());

-- Nenhuma política de INSERT para usuários: o perfil é criado
-- automaticamente pelo gatilho abaixo quando a conta é criada.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- DEPOIS de criar a sua conta no site com o seu e-mail,
-- rode o comando abaixo trocando pelo SEU e-mail para virar
-- o administrador (aprovado e com acesso ao painel):
--
-- update public.profiles
-- set is_admin = true, status = 'approved'
-- where email = 'seu-email@exemplo.com';
-- ============================================================
