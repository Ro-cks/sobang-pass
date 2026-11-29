-- ─────────────────────────────────────────────────────────────
-- 소방합격노트 초기 스키마 (회원 프로필 + 커뮤니티)
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 실행하거나
-- `npx supabase db push` 로 적용하세요.
--
-- 보안 설계
--  · 모든 테이블 RLS 활성화, 앱(anon/authenticated)은 테이블에 직접 접근 불가
--  · 읽기: post_feed / comment_feed 뷰 (익명 글은 작성자 정보를 내보내지 않음)
--  · 쓰기: security definer RPC 함수 (로그인·금칙어·입력 길이 검사)
-- ─────────────────────────────────────────────────────────────

-- ───────── 테이블 ─────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 20),
  created_at timestamptz not null default now()
);
create unique index profiles_nickname_lower_idx on public.profiles (lower(nickname));

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  board text not null check (board in ('free', 'qna', 'worry', 'info')),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 100),
  body text not null check (char_length(body) between 1 and 5000),
  is_anonymous boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index posts_board_created_idx on public.posts (board, created_at desc);
create index posts_author_idx on public.posts (author_id);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  is_anonymous boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index comments_post_idx on public.comments (post_id, created_at);
create index comments_author_idx on public.comments (author_id);

create table public.post_likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- 신고: 관리자는 대시보드 Table Editor 에서 status 를 바꿔 처리합니다.
create table public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment')),
  target_id uuid not null,
  reason text not null check (char_length(reason) between 1 and 200),
  status text not null default 'pending' check (status in ('pending', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);
create index reports_target_idx on public.reports (target_type, target_id);

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  -- 차단 목록에 보여줄 이름 (익명 글에서 차단했다면 '익명 사용자')
  label text not null,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.banned_words (word text primary key);
insert into public.banned_words (word)
values ('시발'), ('씨발'), ('병신'), ('개새끼'), ('좆'), ('지랄'), ('썅');

-- ───────── 권한 / RLS ─────────

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.post_likes enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
alter table public.banned_words enable row level security;

revoke all on public.posts, public.comments, public.post_likes, public.reports, public.blocks, public.banned_words
  from anon, authenticated;
revoke all on public.profiles from anon;
revoke insert, update, delete on public.profiles from authenticated;

-- 내 프로필만 조회 가능 (닉네임 변경은 update_nickname 함수로)
create policy "read own profile" on public.profiles
  for select to authenticated using (id = auth.uid());

-- ───────── 공통 함수 ─────────

create or replace function public.require_uid()
returns uuid
language plpgsql stable
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  return uid;
end;
$$;

create or replace function public.has_banned_word(p_text text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.banned_words w
    where position(w.word in regexp_replace(lower(coalesce(p_text, '')), '[[:space:]]', '', 'g')) > 0
  );
$$;

-- ───────── 회원 ─────────

-- 가입 시 프로필 자동 생성 (닉네임이 없거나 겹치면 '수험생xxxxxxxx')
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  wanted text := trim(coalesce(new.raw_user_meta_data ->> 'nickname', ''));
  fallback text := '수험생' || substr(replace(new.id::text, '-', ''), 1, 8);
begin
  if wanted ~ '^[가-힣a-zA-Z0-9_]{2,12}$' and not public.has_banned_word(wanted) then
    begin
      insert into public.profiles (id, nickname) values (new.id, wanted);
      return new;
    exception when unique_violation then
      null; -- 아래 fallback 으로
    end;
  end if;
  insert into public.profiles (id, nickname) values (new.id, fallback);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_nickname_available(p_nickname text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select not exists (select 1 from public.profiles where lower(nickname) = lower(trim(p_nickname)));
$$;

create or replace function public.update_nickname(p_nickname text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  uid uuid := public.require_uid();
  n text := trim(p_nickname);
begin
  if n !~ '^[가-힣a-zA-Z0-9_]{2,12}$' then
    raise exception 'INVALID_NICKNAME';
  end if;
  if public.has_banned_word(n) then
    raise exception 'BANNED_WORD';
  end if;
  update public.profiles set nickname = n where id = uid;
exception when unique_violation then
  raise exception 'NICKNAME_TAKEN';
end;
$$;

-- 회원 탈퇴: auth.users 삭제 → 프로필·글·댓글·좋아요·신고·차단이 cascade 로 함께 삭제
create or replace function public.delete_my_account()
returns void
language plpgsql security definer
set search_path = public, auth
as $$
declare
  uid uuid := public.require_uid();
begin
  delete from auth.users where id = uid;
end;
$$;
revoke execute on function public.delete_my_account() from anon;

-- ───────── 읽기용 뷰 ─────────
-- 뷰 소유자(postgres) 권한으로 실행되어 RLS 를 우회하므로, 노출 범위를 여기서 직접 제한합니다.
-- (Supabase Security Advisor 의 "security definer view" 경고는 의도된 설계입니다.)

create or replace view public.post_feed as
select
  p.id,
  p.board,
  p.title,
  p.body,
  p.is_anonymous,
  p.created_at,
  case when p.is_anonymous then '익명' else pr.nickname end as author_name,
  coalesce(p.author_id = auth.uid(), false) as is_mine,
  (select count(*) from public.post_likes l where l.post_id = p.id)::int as like_count,
  (select count(*) from public.comments c where c.post_id = p.id and not c.is_hidden)::int as comment_count,
  exists (select 1 from public.post_likes l where l.post_id = p.id and l.user_id = auth.uid()) as liked_by_me
from public.posts p
join public.profiles pr on pr.id = p.author_id
where not p.is_hidden
  and not exists (
    select 1 from public.blocks b where b.blocker_id = auth.uid() and b.blocked_id = p.author_id
  );

create or replace view public.comment_feed as
select
  c.id,
  c.post_id,
  c.body,
  c.is_anonymous,
  c.created_at,
  case when c.is_anonymous then '익명' else pr.nickname end as author_name,
  coalesce(c.author_id = auth.uid(), false) as is_mine,
  (c.author_id = p.author_id) as is_post_author
from public.comments c
join public.posts p on p.id = c.post_id
join public.profiles pr on pr.id = c.author_id
where not c.is_hidden
  and not p.is_hidden
  and not exists (
    select 1 from public.blocks b where b.blocker_id = auth.uid() and b.blocked_id = c.author_id
  );

revoke all on public.post_feed, public.comment_feed from anon, authenticated;
grant select on public.post_feed, public.comment_feed to anon, authenticated;

-- ───────── 쓰기용 RPC ─────────

create or replace function public.create_post(p_board text, p_title text, p_body text, p_is_anonymous boolean default false)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  uid uuid := public.require_uid();
  new_id uuid;
begin
  if public.has_banned_word(p_title || ' ' || p_body) then
    raise exception 'BANNED_WORD';
  end if;
  -- 도배 방지: 1분에 3개까지
  if (select count(*) from public.posts where author_id = uid and created_at > now() - interval '1 minute') >= 3 then
    raise exception 'RATE_LIMITED';
  end if;
  insert into public.posts (board, author_id, title, body, is_anonymous)
  values (p_board, uid, trim(p_title), trim(p_body), coalesce(p_is_anonymous, false))
  returning id into new_id;
  return new_id;
exception when check_violation then
  raise exception 'INVALID_INPUT';
end;
$$;

create or replace function public.delete_post(p_post_id uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  uid uuid := public.require_uid();
begin
  delete from public.posts where id = p_post_id and author_id = uid;
end;
$$;

create or replace function public.create_comment(p_post_id uuid, p_body text, p_is_anonymous boolean default false)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  uid uuid := public.require_uid();
  new_id uuid;
begin
  if not exists (select 1 from public.posts where id = p_post_id and not is_hidden) then
    raise exception 'INVALID_INPUT';
  end if;
  if public.has_banned_word(p_body) then
    raise exception 'BANNED_WORD';
  end if;
  if (select count(*) from public.comments where author_id = uid and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'RATE_LIMITED';
  end if;
  insert into public.comments (post_id, author_id, body, is_anonymous)
  values (p_post_id, uid, trim(p_body), coalesce(p_is_anonymous, false))
  returning id into new_id;
  return new_id;
exception when check_violation then
  raise exception 'INVALID_INPUT';
end;
$$;

create or replace function public.delete_comment(p_comment_id uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  uid uuid := public.require_uid();
begin
  delete from public.comments where id = p_comment_id and author_id = uid;
end;
$$;

create or replace function public.toggle_like(p_post_id uuid)
returns json
language plpgsql security definer
set search_path = public
as $$
declare
  uid uuid := public.require_uid();
  now_liked boolean;
begin
  delete from public.post_likes where post_id = p_post_id and user_id = uid;
  if found then
    now_liked := false;
  else
    insert into public.post_likes (post_id, user_id) values (p_post_id, uid);
    now_liked := true;
  end if;
  return json_build_object(
    'liked', now_liked,
    'like_count', (select count(*) from public.post_likes where post_id = p_post_id)
  );
end;
$$;

-- 신고 5건이 쌓이면 검토 전까지 자동 숨김
create or replace function public.report_content(p_target_type text, p_target_id uuid, p_reason text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  uid uuid := public.require_uid();
  n int;
begin
  insert into public.reports (reporter_id, target_type, target_id, reason)
  values (uid, p_target_type, p_target_id, left(coalesce(p_reason, '기타'), 200))
  on conflict (reporter_id, target_type, target_id) do nothing;

  select count(*) into n from public.reports
  where target_type = p_target_type and target_id = p_target_id and status = 'pending';

  if n >= 5 then
    if p_target_type = 'post' then
      update public.posts set is_hidden = true where id = p_target_id;
    else
      update public.comments set is_hidden = true where id = p_target_id;
    end if;
  end if;
end;
$$;

create or replace function public.block_author(p_target_type text, p_target_id uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  uid uuid := public.require_uid();
  target uuid;
  anon boolean;
  nick text;
begin
  if p_target_type = 'post' then
    select author_id, is_anonymous into target, anon from public.posts where id = p_target_id;
  else
    select author_id, is_anonymous into target, anon from public.comments where id = p_target_id;
  end if;
  if target is null or target = uid then
    raise exception 'INVALID_INPUT';
  end if;
  select nickname into nick from public.profiles where id = target;
  insert into public.blocks (blocker_id, blocked_id, label)
  values (uid, target, case when anon then '익명 사용자' else nick end)
  on conflict (blocker_id, blocked_id) do nothing;
end;
$$;

create or replace function public.list_blocked()
returns table (blocked_id uuid, label text, created_at timestamptz)
language sql stable security definer
set search_path = public
as $$
  select b.blocked_id, b.label, b.created_at
  from public.blocks b
  where b.blocker_id = auth.uid()
  order by b.created_at desc;
$$;

create or replace function public.unblock_user(p_blocked_id uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  uid uuid := public.require_uid();
begin
  delete from public.blocks where blocker_id = uid and blocked_id = p_blocked_id;
end;
$$;

-- ───────── 운영 참고 쿼리 (실행 X, 필요할 때 SQL Editor 에서) ─────────
-- 처리 대기 중인 신고:
--   select r.*, coalesce(p.title, c.body) as content
--   from reports r
--   left join posts p on r.target_type = 'post' and p.id = r.target_id
--   left join comments c on r.target_type = 'comment' and c.id = r.target_id
--   where r.status = 'pending' order by r.created_at;
-- 게시물 숨김/복구:  update posts set is_hidden = true where id = '...';
