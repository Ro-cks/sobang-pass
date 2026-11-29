import type { SupabaseClient } from '@supabase/supabase-js';

import type { BoardId, Comment, CommunityService, Post } from './types';

/**
 * Supabase 커뮤니티. 읽기는 post_feed / comment_feed 뷰, 쓰기는 RPC 함수로만 합니다.
 * (테이블 직접 접근은 막혀 있어 익명 글 작성자가 노출되지 않습니다 — supabase/migrations 참고)
 */

type PostRow = {
  id: string;
  board: BoardId;
  title: string;
  body: string;
  author_name: string;
  is_anonymous: boolean;
  is_mine: boolean;
  created_at: string;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
};

type CommentRow = {
  id: string;
  post_id: string;
  body: string;
  author_name: string;
  is_anonymous: boolean;
  is_mine: boolean;
  is_post_author: boolean;
  created_at: string;
};

const POST_COLUMNS =
  'id, board, title, body, author_name, is_anonymous, is_mine, created_at, like_count, comment_count, liked_by_me';

const toPost = (r: PostRow): Post => ({
  id: r.id,
  board: r.board,
  title: r.title,
  body: r.body,
  authorName: r.author_name,
  isAnonymous: r.is_anonymous,
  isMine: r.is_mine,
  createdAt: r.created_at,
  likeCount: r.like_count,
  commentCount: r.comment_count,
  likedByMe: r.liked_by_me,
});

const toComment = (r: CommentRow): Comment => ({
  id: r.id,
  postId: r.post_id,
  body: r.body,
  authorName: r.author_name,
  isAnonymous: r.is_anonymous,
  isMine: r.is_mine,
  isPostAuthor: r.is_post_author,
  createdAt: r.created_at,
});

function check<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error;
  return data;
}

export function createSupabaseCommunity(supabase: SupabaseClient): CommunityService {
  return {
    mode: 'supabase',

    async listPosts({ board, before, search, limit = 20 }) {
      let query = supabase
        .from('post_feed')
        .select(POST_COLUMNS)
        .eq('board', board)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (before) query = query.lt('created_at', before);
      const term = search?.replace(/[^\p{L}\p{N}\s]/gu, '').trim();
      if (term) query = query.or(`title.ilike.%${term}%,body.ilike.%${term}%`);
      return (check(await query) as PostRow[]).map(toPost);
    },

    async getPost(id) {
      const row = check(await supabase.from('post_feed').select(POST_COLUMNS).eq('id', id).maybeSingle());
      return row ? toPost(row as PostRow) : null;
    },

    async createPost({ board, title, body, isAnonymous }) {
      return check(
        await supabase.rpc('create_post', {
          p_board: board,
          p_title: title,
          p_body: body,
          p_is_anonymous: isAnonymous,
        }),
      ) as string;
    },

    async deletePost(id) {
      check(await supabase.rpc('delete_post', { p_post_id: id }));
    },

    async listComments(postId) {
      const rows = check(
        await supabase
          .from('comment_feed')
          .select('id, post_id, body, author_name, is_anonymous, is_mine, is_post_author, created_at')
          .eq('post_id', postId)
          .order('created_at', { ascending: true }),
      );
      return (rows as CommentRow[]).map(toComment);
    },

    async createComment({ postId, body, isAnonymous }) {
      check(await supabase.rpc('create_comment', { p_post_id: postId, p_body: body, p_is_anonymous: isAnonymous }));
    },

    async deleteComment(id) {
      check(await supabase.rpc('delete_comment', { p_comment_id: id }));
    },

    async toggleLike(postId) {
      const res = check(await supabase.rpc('toggle_like', { p_post_id: postId })) as { liked: boolean; like_count: number };
      return { liked: res.liked, likeCount: res.like_count };
    },

    async report({ targetType, targetId, reason }) {
      check(await supabase.rpc('report_content', { p_target_type: targetType, p_target_id: targetId, p_reason: reason }));
    },

    async blockAuthor({ targetType, targetId }) {
      check(await supabase.rpc('block_author', { p_target_type: targetType, p_target_id: targetId }));
    },

    async listBlocked() {
      const rows = check(await supabase.rpc('list_blocked')) as { blocked_id: string; label: string; created_at: string }[];
      return rows.map((r) => ({ blockedId: r.blocked_id, label: r.label, createdAt: r.created_at }));
    },

    async unblock(blockedId) {
      check(await supabase.rpc('unblock_user', { p_blocked_id: blockedId }));
    },
  };
}
