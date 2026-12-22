-- Run once in a NEW Supabase project in SQL Editor.
begin;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 nickname text not null check(char_length(nickname) between 1 and 30),
 xp integer not null default 0 check(xp>=0),
 role text not null default 'member' check(role in ('member','admin'))
);
create table public.posts (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references public.profiles(id) on delete cascade,
 board_id text not null check(board_id in ('free','prayer','thanks','word','testimony','counsel','notice')),
 title text not null check(char_length(btrim(title)) between 1 and 120),
 body text not null check(char_length(btrim(body)) between 1 and 10000),
 created_at timestamptz not null default now(),
 hidden boolean not null default false
);
create table public.comments (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.posts(id) on delete cascade,
 author_id uuid not null references public.profiles(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 2000),
 created_at timestamptz not null default now(),
 parent_id uuid,
 unique(id,post_id),
 foreign key(parent_id,post_id) references public.comments(id,post_id) on delete cascade
);
create table public.votes (
 post_id uuid not null references public.posts(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 primary key(post_id,user_id)
);
create table public.banners (
 id uuid primary key default gen_random_uuid(),
 title text not null check(char_length(btrim(title)) between 1 and 80),
 description text not null default '' check(char_length(description)<=180),
 link text not null default '' check(link='' or link ~* '^https?://'),
 active boolean not null default true
);
create index posts_board_date on public.posts(board_id,created_at desc);
create index comments_post on public.comments(post_id);
create index comments_parent on public.comments(parent_id);
create index votes_user on public.votes(user_id);
create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin')
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;
create function public.create_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,nickname) values(new.id,left(coalesce(nullif(btrim(new.raw_user_meta_data->>'nickname'),''),'새로운 회원'),30));
 return new;
end
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.create_profile();
revoke all on function public.create_profile() from public,anon,authenticated;
create function public.award_xp() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.profiles set xp=xp+case when tg_table_name='posts' then 20 else 5 end where id=new.author_id;
 return new;
end
$$;
create trigger post_xp after insert on public.posts for each row execute function public.award_xp();
create trigger comment_xp after insert on public.comments for each row execute function public.award_xp();
revoke all on function public.award_xp() from public,anon,authenticated;
create function public.check_reply() returns trigger language plpgsql set search_path='' as $$
begin
 if new.parent_id is not null and not exists(select 1 from public.comments where id=new.parent_id and post_id=new.post_id and parent_id is null) then
 raise exception 'Replies must belong to a top-level comment in the same post';
 end if;
 return new;
end
$$;
create trigger comment_reply before insert on public.comments for each row execute function public.check_reply();

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.votes enable row level security;
alter table public.banners enable row level security;
-- Explicit grants: no browser can set XP, profile role, post timestamps or hidden status.
revoke all on public.profiles,public.posts,public.comments,public.votes,public.banners from anon,authenticated;
grant select on public.profiles,public.posts,public.comments,public.votes,public.banners to anon,authenticated;
grant insert (author_id,board_id,title,body) on public.posts to authenticated;
grant delete on public.posts to authenticated;
grant insert (post_id,author_id,body,parent_id) on public.comments to authenticated;
grant delete on public.comments to authenticated;
grant insert(post_id,user_id),delete on public.votes to authenticated;
grant insert(title,description,link,active),update(active),delete on public.banners to authenticated;
create policy profile_read on public.profiles for select using(true);
create policy posts_read on public.posts for select using(not hidden or public.is_admin() or author_id=(select auth.uid()));
create policy posts_create on public.posts for insert to authenticated with check(author_id=(select auth.uid()) and (board_id<>'notice' or public.is_admin()));
create policy posts_delete on public.posts for delete to authenticated using(author_id=(select auth.uid()) or public.is_admin());
create policy comments_read on public.comments for select using(exists(select 1 from public.posts where posts.id=post_id));
create policy comments_create on public.comments for insert to authenticated with check(author_id=(select auth.uid()) and exists(select 1 from public.posts where posts.id=post_id and not hidden));
create policy comments_delete on public.comments for delete to authenticated using(author_id=(select auth.uid()) or public.is_admin());
create policy votes_read on public.votes for select using(exists(select 1 from public.posts where posts.id=post_id));
create policy votes_create on public.votes for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.posts where posts.id=post_id and not hidden));
create policy votes_delete on public.votes for delete to authenticated using(user_id=(select auth.uid()));
create policy banners_read on public.banners for select using(active or public.is_admin());
create policy banners_create on public.banners for insert to authenticated with check(public.is_admin());
create policy banners_update on public.banners for update to authenticated using(public.is_admin()) with check(public.is_admin());
create policy banners_delete on public.banners for delete to authenticated using(public.is_admin());
commit;
-- 회원가입 후 운영자 UUID를 확인한 다음 SQL Editor에서만 실행:
-- select id,nickname from public.profiles;
-- update public.profiles set role='admin' where id='YOUR-USER-UUID';
