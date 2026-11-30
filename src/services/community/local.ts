import AsyncStorage from '@react-native-async-storage/async-storage';

import { findBannedWord } from '@/lib/moderation';
import { makeId } from '@/lib/random';
import type { AppUser } from '@/services/auth';

import type { BoardId, Comment, CommunityService, Post, TargetType } from './types';

/**
 * 체험 모드용 커뮤니티 (Supabase 연결 전).
 * 글·댓글이 이 기기에만 저장되며, Supabase 버전과 같은 기능을 흉내냅니다.
 */

interface LocalPost {
  id: string;
  board: BoardId;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  isAnonymous: boolean;
  createdAt: string;
  hidden?: boolean;
}

interface LocalComment {
  id: string;
  postId: string;
  body: string;
  authorId: string;
  authorName: string;
  isAnonymous: boolean;
  createdAt: string;
  hidden?: boolean;
}

interface LocalDb {
  posts: LocalPost[];
  comments: LocalComment[];
  likes: { postId: string; userId: string }[];
  reports: { reporterId: string; targetType: TargetType; targetId: string; reason: string }[];
  blocks: { blockerId: string; blockedId: string; label: string; createdAt: string }[];
}

const KEY = 'demo-community-v1';
const HIDE_AFTER_REPORTS = 5;

const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

function seed(): LocalDb {
  return {
    posts: [
      {
        id: 'seed-p1',
        board: 'free',
        title: '[샘플] 오늘부터 같이 공부할 분 계신가요?',
        body: '매일 아침 7시에 개념카드 30장 돌리고 인증하는 스터디 하실 분 구해요. 댓글 남겨주세요!',
        authorId: 'seed-u1',
        authorName: '합격가즈아',
        isAnonymous: false,
        createdAt: ago(2),
      },
      {
        id: 'seed-p2',
        board: 'qna',
        title: '[샘플] 플래시오버랑 백드래프트 헷갈려요',
        body: '둘 다 갑자기 불이 확 번지는 현상 같은데, 시험에서 어떻게 구분하면 될까요?',
        authorId: 'seed-u2',
        authorName: '소방새내기',
        isAnonymous: false,
        createdAt: ago(5),
      },
      {
        id: 'seed-p3',
        board: 'worry',
        title: '[샘플] 직장 다니면서 준비하는데 너무 지쳐요',
        body: '퇴근하고 공부하려니 집중이 안 되네요. 다들 어떻게 버티시나요…',
        authorId: 'seed-u3',
        authorName: '익명',
        isAnonymous: true,
        createdAt: ago(9),
      },
      {
        id: 'seed-p4',
        board: 'info',
        title: '[샘플] 체력시험 준비 팁 정리',
        body: '체력시험은 종목별 측정 방법이 공고문에 자세히 나와 있어요. 꼭 최신 공고문을 확인하고 준비하세요. (공고 출처: 소방청 홈페이지)',
        authorId: 'seed-u1',
        authorName: '합격가즈아',
        isAnonymous: false,
        createdAt: ago(26),
      },
    ],
    comments: [
      {
        id: 'seed-c1',
        postId: 'seed-p2',
        body: '플래시오버는 성장기→최성기, 실 전체가 착화! 백드래프트는 밀폐 공간에 산소가 갑자기 들어오면서 폭발하는 거예요. 감쇠기에 주로 생겨요.',
        authorId: 'seed-u1',
        authorName: '합격가즈아',
        isAnonymous: false,
        createdAt: ago(4),
      },
      {
        id: 'seed-c2',
        postId: 'seed-p3',
        body: '저도 그랬어요. 출퇴근길에 개념카드만 보는 걸로 시작해 보세요. 힘내세요!',
        authorId: 'seed-u2',
        authorName: '소방새내기',
        isAnonymous: false,
        createdAt: ago(8),
      },
    ],
    likes: [
      { postId: 'seed-p2', userId: 'seed-u1' },
      { postId: 'seed-p3', userId: 'seed-u1' },
      { postId: 'seed-p3', userId: 'seed-u2' },
    ],
    reports: [],
    blocks: [],
  };
}

async function load(): Promise<LocalDb> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw) return JSON.parse(raw) as LocalDb;
  const db = seed();
  await save(db);
  return db;
}

async function save(db: LocalDb) {
  await AsyncStorage.setItem(KEY, JSON.stringify(db));
}

function assertClean(...texts: string[]) {
  if (texts.some((t) => findBannedWord(t))) throw new Error('BANNED_WORD');
}

export async function purgeLocalUserContent(userId: string) {
  const db = await load();
  const myPostIds = new Set(db.posts.filter((p) => p.authorId === userId).map((p) => p.id));
  await save({
    posts: db.posts.filter((p) => p.authorId !== userId),
    comments: db.comments.filter((c) => c.authorId !== userId && !myPostIds.has(c.postId)),
    likes: db.likes.filter((l) => l.userId !== userId && !myPostIds.has(l.postId)),
    reports: db.reports.filter((r) => r.reporterId !== userId),
    blocks: db.blocks.filter((b) => b.blockerId !== userId && b.blockedId !== userId),
  });
}

export function createLocalCommunity(user: AppUser | null): CommunityService {
  const uid = user?.id ?? null;
  const requireUser = () => {
    if (!user) throw new Error('AUTH_REQUIRED');
    return user;
  };
  const blockedSet = (db: LocalDb) => new Set(db.blocks.filter((b) => b.blockerId === uid).map((b) => b.blockedId));

  const toPost = (db: LocalDb, p: LocalPost): Post => ({
    id: p.id,
    board: p.board,
    title: p.title,
    body: p.body,
    authorName: p.isAnonymous ? '익명' : p.authorName,
    isAnonymous: p.isAnonymous,
    isMine: p.authorId === uid,
    createdAt: p.createdAt,
    likeCount: db.likes.filter((l) => l.postId === p.id).length,
    commentCount: db.comments.filter((c) => c.postId === p.id && !c.hidden).length,
    likedByMe: db.likes.some((l) => l.postId === p.id && l.userId === uid),
  });

  return {
    mode: 'demo',

    async listPosts({ board, before, search, limit = 20 }) {
      const db = await load();
      const blocked = blockedSet(db);
      const q = search?.trim().toLowerCase();
      return db.posts
        .filter((p) => p.board === board && !p.hidden && !blocked.has(p.authorId))
        .filter((p) => !before || p.createdAt < before)
        .filter((p) => !q || p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit)
        .map((p) => toPost(db, p));
    },

    async getPost(id) {
      const db = await load();
      const p = db.posts.find((x) => x.id === id && !x.hidden);
      if (!p || blockedSet(db).has(p.authorId)) return null;
      return toPost(db, p);
    },

    async createPost({ board, title, body, isAnonymous }) {
      const me = requireUser();
      assertClean(title, body);
      const db = await load();
      const id = makeId();
      db.posts.push({
        id,
        board,
        title: title.trim(),
        body: body.trim(),
        authorId: me.id,
        authorName: me.nickname,
        isAnonymous,
        createdAt: new Date().toISOString(),
      });
      await save(db);
      return id;
    },

    async deletePost(id) {
      const me = requireUser();
      const db = await load();
      db.posts = db.posts.filter((p) => !(p.id === id && p.authorId === me.id));
      db.comments = db.comments.filter((c) => c.postId !== id || db.posts.some((p) => p.id === id));
      await save(db);
    },

    async listComments(postId) {
      const db = await load();
      const blocked = blockedSet(db);
      const post = db.posts.find((p) => p.id === postId);
      return db.comments
        .filter((c) => c.postId === postId && !c.hidden && !blocked.has(c.authorId))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map<Comment>((c) => ({
          id: c.id,
          postId: c.postId,
          body: c.body,
          authorName: c.isAnonymous ? '익명' : c.authorName,
          isAnonymous: c.isAnonymous,
          isMine: c.authorId === uid,
          isPostAuthor: c.authorId === post?.authorId,
          createdAt: c.createdAt,
        }));
    },

    async createComment({ postId, body, isAnonymous }) {
      const me = requireUser();
      assertClean(body);
      const db = await load();
      db.comments.push({
        id: makeId(),
        postId,
        body: body.trim(),
        authorId: me.id,
        authorName: me.nickname,
        isAnonymous,
        createdAt: new Date().toISOString(),
      });
      await save(db);
    },

    async deleteComment(id) {
      const me = requireUser();
      const db = await load();
      db.comments = db.comments.filter((c) => !(c.id === id && c.authorId === me.id));
      await save(db);
    },

    async toggleLike(postId) {
      const me = requireUser();
      const db = await load();
      const exists = db.likes.some((l) => l.postId === postId && l.userId === me.id);
      db.likes = exists
        ? db.likes.filter((l) => !(l.postId === postId && l.userId === me.id))
        : [...db.likes, { postId, userId: me.id }];
      await save(db);
      return { liked: !exists, likeCount: db.likes.filter((l) => l.postId === postId).length };
    },

    async report({ targetType, targetId, reason }) {
      const me = requireUser();
      const db = await load();
      if (!db.reports.some((r) => r.reporterId === me.id && r.targetType === targetType && r.targetId === targetId)) {
        db.reports.push({ reporterId: me.id, targetType, targetId, reason });
      }
      const count = db.reports.filter((r) => r.targetType === targetType && r.targetId === targetId).length;
      if (count >= HIDE_AFTER_REPORTS) {
        const list = targetType === 'post' ? db.posts : db.comments;
        const item = list.find((x) => x.id === targetId);
        if (item) item.hidden = true;
      }
      await save(db);
    },

    async blockAuthor({ targetType, targetId }) {
      const me = requireUser();
      const db = await load();
      const item = (targetType === 'post' ? db.posts : db.comments).find((x) => x.id === targetId);
      if (!item || item.authorId === me.id) throw new Error('INVALID_INPUT');
      if (!db.blocks.some((b) => b.blockerId === me.id && b.blockedId === item.authorId)) {
        db.blocks.push({
          blockerId: me.id,
          blockedId: item.authorId,
          label: item.isAnonymous ? '익명 사용자' : item.authorName,
          createdAt: new Date().toISOString(),
        });
      }
      await save(db);
    },

    async listBlocked() {
      const db = await load();
      return db.blocks
        .filter((b) => b.blockerId === uid)
        .map((b) => ({ blockedId: b.blockedId, label: b.label, createdAt: b.createdAt }));
    },

    async unblock(blockedId) {
      const me = requireUser();
      const db = await load();
      db.blocks = db.blocks.filter((b) => !(b.blockerId === me.id && b.blockedId === blockedId));
      await save(db);
    },
  };
}
