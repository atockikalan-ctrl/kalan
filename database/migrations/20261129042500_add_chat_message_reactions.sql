-- KALANGAMER direct and group message reactions.
-- Applied to Supabase project oylzvrngrjfbsawmtjll on 2026-11-29.

create table public.message_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('👍','❤️','😂','😮','😢','🔥')),
  created_at timestamptz not null default now(),
  unique (message_id, user_id, emoji)
);

create table public.group_message_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.group_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('👍','❤️','😂','😮','😢','🔥')),
  created_at timestamptz not null default now(),
  unique (message_id, user_id, emoji)
);

alter table public.message_reactions enable row level security;
alter table public.group_message_reactions enable row level security;

grant select, insert, delete on public.message_reactions to authenticated;
grant select, insert, delete on public.group_message_reactions to authenticated;

create policy "Conversation members can view message reactions"
on public.message_reactions for select to authenticated
using (
  exists (
    select 1 from public.messages m
    join public.conversations c on c.id = m.conversation_id
    where m.id = message_id
      and (c.participant_one = (select auth.uid()) or c.participant_two = (select auth.uid()))
  )
);

create policy "Conversation members can add their own reactions"
on public.message_reactions for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.messages m
    join public.conversations c on c.id = m.conversation_id
    where m.id = message_id
      and (c.participant_one = (select auth.uid()) or c.participant_two = (select auth.uid()))
  )
);

create policy "Users can remove their own message reactions"
on public.message_reactions for delete to authenticated
using (user_id = (select auth.uid()));

create policy "Group members can view group message reactions"
on public.group_message_reactions for select to authenticated
using (
  exists (
    select 1 from public.group_messages gm
    join public.group_conversation_members cm on cm.conversation_id = gm.conversation_id
    where gm.id = message_id and cm.user_id = (select auth.uid())
  )
);

create policy "Group members can add their own reactions"
on public.group_message_reactions for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.group_messages gm
    join public.group_conversation_members cm on cm.conversation_id = gm.conversation_id
    where gm.id = message_id and cm.user_id = (select auth.uid())
  )
);

create policy "Users can remove their own group message reactions"
on public.group_message_reactions for delete to authenticated
using (user_id = (select auth.uid()));

create index message_reactions_user_id_idx on public.message_reactions(user_id);
create index group_message_reactions_user_id_idx on public.group_message_reactions(user_id);
