-- 0003 · handle_new_user solo se usa desde el trigger de auth.users:
-- no debe exponerse como RPC (aviso 0028/0029 del linter de Supabase).
revoke execute on function public.handle_new_user() from public, anon, authenticated;
