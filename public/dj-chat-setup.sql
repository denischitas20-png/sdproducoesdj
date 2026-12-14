-- CHAT PRIVADO DOS DJs — DJ Dario × DJ Slash
-- Antes de executar: no Supabase, abra Storage e crie um bucket PRIVADO chamado dj-chat-media.
-- Depois execute este arquivo inteiro no SQL Editor.

create table if not exists public.dj_private_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 64),
  avatar_url text,
  message text not null default '' check (char_length(message) <= 1000),
  message_type text not null default 'text' check (message_type in ('text', 'image', 'audio')),
  media_path text,
  media_mime text,
  created_at timestamptz not null default now(),
  constraint dj_private_messages_content_check check (
    (message_type = 'text' and char_length(message) > 0 and media_path is null)
    or
    (message_type in ('image', 'audio') and media_path is not null)
  )
);

grant select, insert, delete on public.dj_private_messages to authenticated;
grant all on public.dj_private_messages to service_role;
revoke all on public.dj_private_messages from anon;

alter table public.dj_private_messages enable row level security;
create index if not exists dj_private_messages_created_at_idx on public.dj_private_messages (created_at desc);
create index if not exists dj_private_messages_user_id_idx on public.dj_private_messages (user_id);

drop policy if exists "DJs autorizados leem chat privado" on public.dj_private_messages;
create policy "DJs autorizados leem chat privado"
on public.dj_private_messages for select to authenticated
using ((select public.is_dj_admin()));

drop policy if exists "DJs autorizados enviam chat privado" on public.dj_private_messages;
create policy "DJs autorizados enviam chat privado"
on public.dj_private_messages for insert to authenticated
with check ((select public.is_dj_admin()) and (select auth.uid()) = user_id);

drop policy if exists "DJs apagam suas mensagens privadas" on public.dj_private_messages;
create policy "DJs apagam suas mensagens privadas"
on public.dj_private_messages for delete to authenticated
using ((select public.is_dj_admin()) and (select auth.uid()) = user_id);

-- O bucket dj-chat-media deve ser criado como PRIVADO no menu Storage.
drop policy if exists "DJs leem midia privada" on storage.objects;
create policy "DJs leem midia privada"
on storage.objects for select to authenticated
using (bucket_id = 'dj-chat-media' and (select public.is_dj_admin()));

drop policy if exists "DJs enviam midia privada" on storage.objects;
create policy "DJs enviam midia privada"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'dj-chat-media'
  and (select public.is_dj_admin())
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "DJs apagam sua midia privada" on storage.objects;
create policy "DJs apagam sua midia privada"
on storage.objects for delete to authenticated
using (
  bucket_id = 'dj-chat-media'
  and (select public.is_dj_admin())
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

-- Ativa as mensagens instantâneas quando a publicação Realtime existir.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'dj_private_messages'
    ) then
    alter publication supabase_realtime add table public.dj_private_messages;
  end if;
end $$;
