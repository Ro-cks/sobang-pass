import type { IconName } from '@/components/ui';

export type BoardId = 'free' | 'qna' | 'worry' | 'info';

export interface Board {
  id: BoardId;
  name: string;
  description: string;
  icon: IconName;
  /** 글쓰기 화면에서 익명이 기본으로 켜지는지 */
  anonymousByDefault: boolean;
  writeHint: string;
}

export const BOARDS: Board[] = [
  {
    id: 'free',
    name: '자유',
    description: '수험생활 이야기를 자유롭게 나눠요',
    icon: 'chatbubble-ellipses',
    anonymousByDefault: false,
    writeHint: '오늘 공부한 내용, 스터디 모집, 소소한 일상까지 자유롭게 적어주세요.',
  },
  {
    id: 'qna',
    name: '질문답변',
    description: '모르는 문제·개념을 물어보고 답해요',
    icon: 'help-circle',
    anonymousByDefault: false,
    writeHint: '과목과 문제(또는 개념)를 함께 적으면 더 빨리 답변을 받을 수 있어요.',
  },
  {
    id: 'worry',
    name: '고민상담',
    description: '익명으로 고민을 털어놓고 응원해요',
    icon: 'heart',
    anonymousByDefault: true,
    writeHint: '익명으로 편하게 털어놓으세요. 서로 따뜻한 말로 응원해 주세요.',
  },
  {
    id: 'info',
    name: '정보공유',
    description: '시험 공고·체력·면접 정보를 나눠요',
    icon: 'megaphone',
    anonymousByDefault: false,
    writeHint: '출처(공고문 링크 등)를 함께 적어주세요. 허위 정보는 삭제될 수 있어요.',
  },
];

export const BOARD_MAP = Object.fromEntries(BOARDS.map((b) => [b.id, b])) as Record<BoardId, Board>;

export interface Post {
  id: string;
  board: BoardId;
  title: string;
  body: string;
  authorName: string;
  isAnonymous: boolean;
  isMine: boolean;
  createdAt: string;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  body: string;
  authorName: string;
  isAnonymous: boolean;
  isMine: boolean;
  isPostAuthor: boolean;
  createdAt: string;
}

export interface BlockedUser {
  blockedId: string;
  label: string;
  createdAt: string;
}

export type TargetType = 'post' | 'comment';

export interface CommunityService {
  mode: 'supabase' | 'demo';
  listPosts(opts: { board: BoardId; before?: string; search?: string; limit?: number }): Promise<Post[]>;
  getPost(id: string): Promise<Post | null>;
  createPost(input: { board: BoardId; title: string; body: string; isAnonymous: boolean }): Promise<string>;
  deletePost(id: string): Promise<void>;
  listComments(postId: string): Promise<Comment[]>;
  createComment(input: { postId: string; body: string; isAnonymous: boolean }): Promise<void>;
  deleteComment(id: string): Promise<void>;
  toggleLike(postId: string): Promise<{ liked: boolean; likeCount: number }>;
  report(input: { targetType: TargetType; targetId: string; reason: string }): Promise<void>;
  blockAuthor(input: { targetType: TargetType; targetId: string }): Promise<void>;
  listBlocked(): Promise<BlockedUser[]>;
  unblock(blockedId: string): Promise<void>;
}
