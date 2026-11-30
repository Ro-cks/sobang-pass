import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OptionsSheet, type SheetOption } from '@/components/OptionsSheet';
import { Badge, EmptyState, IconButton } from '@/components/ui';
import { alert, confirm } from '@/lib/confirm';
import { timeAgo } from '@/lib/date';
import { findBannedWord, REPORT_REASONS } from '@/lib/moderation';
import { friendlyError } from '@/lib/supabase';
import { useAuth } from '@/services/auth';
import { BOARD_MAP, useCommunity, type Comment, type Post, type TargetType } from '@/services/community';
import { toast } from '@/stores/toast';
import { CONTENT_MAX_WIDTH, colors, radius, type } from '@/theme';

type MenuTarget = { type: TargetType; id: string; mine: boolean };

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const community = useCommunity();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  /** null이면 게시판 기본값(고민상담은 익명)을 따릅니다. */
  const [anonChoice, setAnonChoice] = useState<boolean | null>(null);
  const [sending, setSending] = useState(false);
  const [menu, setMenu] = useState<MenuTarget | null>(null);
  const [reportTarget, setReportTarget] = useState<{ type: TargetType; id: string } | null>(null);

  const fetchAll = useCallback(() => Promise.all([community.getPost(id), community.listComments(id)]), [community, id]);

  /** 댓글 작성·삭제 후 다시 불러오기 */
  const load = async () => {
    try {
      const [p, c] = await fetchAll();
      setPost(p);
      setComments(c);
      setError(null);
    } catch (e) {
      setError(friendlyError(e));
    }
  };

  useEffect(() => {
    let alive = true;
    fetchAll()
      .then(([p, c]) => {
        if (!alive) return;
        setPost(p);
        setComments(c);
        setError(null);
      })
      .catch((e) => alive && setError(friendlyError(e)))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [fetchAll]);

  const requireLogin = () => {
    if (user) return true;
    router.push('/auth/login');
    return false;
  };

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      alert('처리하지 못했어요', friendlyError(e));
    }
  };

  const like = () =>
    requireLogin() &&
    run(async () => {
      if (!post) return;
      const r = await community.toggleLike(post.id);
      setPost({ ...post, likedByMe: r.liked, likeCount: r.likeCount });
    });

  const send = () => {
    if (!requireLogin()) return;
    const body = text.trim();
    if (!body) return;
    if (findBannedWord(body)) {
      alert('사용할 수 없는 단어가 있어요', '서로 존중하는 표현으로 바꿔주세요.');
      return;
    }
    setSending(true);
    run(async () => {
      await community.createComment({ postId: id, body, isAnonymous: anonymous });
      setText('');
      await load();
    }).finally(() => setSending(false));
  };

  const menuOptions = (target: MenuTarget): SheetOption[] => {
    if (target.mine) {
      return [
        {
          label: target.type === 'post' ? '글 삭제' : '댓글 삭제',
          icon: 'trash-outline',
          destructive: true,
          onPress: async () => {
            const ok = await confirm('삭제할까요?', '삭제하면 되돌릴 수 없어요.', { okText: '삭제', destructive: true });
            if (!ok) return;
            run(async () => {
              if (target.type === 'post') {
                await community.deletePost(target.id);
                toast('글을 삭제했어요');
                router.back();
              } else {
                await community.deleteComment(target.id);
                await load();
              }
            });
          },
        },
      ];
    }
    return [
      {
        label: '신고하기',
        icon: 'flag-outline',
        onPress: () => requireLogin() && setReportTarget({ type: target.type, id: target.id }),
      },
      {
        label: '이 사용자 차단',
        icon: 'ban-outline',
        destructive: true,
        onPress: async () => {
          if (!requireLogin()) return;
          const ok = await confirm('이 사용자를 차단할까요?', '차단하면 이 사용자의 글과 댓글이 더 이상 보이지 않아요. MY > 차단한 사용자에서 풀 수 있어요.', {
            okText: '차단',
            destructive: true,
          });
          if (!ok) return;
          run(async () => {
            await community.blockAuthor({ targetType: target.type, targetId: target.id });
            toast('차단했어요');
            if (target.type === 'post') router.back();
            else await load();
          });
        },
      },
    ];
  };

  if (loading) return <ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} />;
  if (error) return <EmptyState icon="cloud-offline-outline" title="글을 불러오지 못했어요" description={error} actionLabel="다시 시도" onAction={load} />;
  if (!post) return <EmptyState icon="document-outline" title="삭제되었거나 볼 수 없는 글이에요" actionLabel="돌아가기" onAction={() => router.back()} />;

  const board = BOARD_MAP[post.board];
  const anonymous = anonChoice ?? board.anonymousByDefault;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior="padding" keyboardVerticalOffset={insets.top + 44}>
      <Stack.Screen
        options={{
          title: `${board.name} 게시판`,
          headerRight: () => (
            <IconButton icon="ellipsis-horizontal" label="더보기" onPress={() => setMenu({ type: 'post', id: post.id, mine: post.isMine })} />
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          <View style={styles.postCard}>
            <Badge label={board.name} color={colors.primary} bg={colors.primarySoft} />
            <Text style={type.h1}>{post.title}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.author}>{post.authorName}</Text>
              <Text style={type.caption}>· {timeAgo(post.createdAt)}</Text>
            </View>
            <Text style={[type.body, { marginTop: 8 }]}>{post.body}</Text>
            <View style={styles.actionRow}>
              <Pressable onPress={like} style={[styles.likeBtn, post.likedByMe && styles.likeBtnActive]} accessibilityRole="button" accessibilityLabel="좋아요">
                <Ionicons name={post.likedByMe ? 'heart' : 'heart-outline'} size={18} color={post.likedByMe ? colors.primary : colors.textSub} />
                <Text style={[styles.likeText, post.likedByMe && { color: colors.primary }]}>공감 {post.likeCount}</Text>
              </Pressable>
            </View>
          </View>

          <Text style={[type.h3, { marginTop: 8 }]}>댓글 {comments.length}</Text>
          {comments.length === 0 ? <Text style={type.bodySub}>첫 댓글을 남겨보세요.</Text> : null}
          {comments.map((c) => (
            <View key={c.id} style={styles.comment}>
              <View style={styles.commentHead}>
                <Text style={styles.author}>{c.authorName}</Text>
                {c.isPostAuthor ? <Badge label="작성자" color={colors.info} bg={colors.infoSoft} /> : null}
                <Text style={type.caption}>· {timeAgo(c.createdAt)}</Text>
                <View style={{ flex: 1 }} />
                <Pressable onPress={() => setMenu({ type: 'comment', id: c.id, mine: c.isMine })} hitSlop={10} accessibilityLabel="댓글 메뉴">
                  <Ionicons name="ellipsis-horizontal" size={16} color={colors.textMuted} />
                </Pressable>
              </View>
              <Text style={type.body}>{c.body}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.inputBar, { paddingBottom: insets.bottom + 8 }]}>
        <View style={styles.inputInner}>
          <Pressable onPress={() => setAnonChoice(!anonymous)} style={styles.anonToggle} accessibilityRole="checkbox" accessibilityState={{ checked: anonymous }}>
            <Ionicons name={anonymous ? 'checkbox' : 'square-outline'} size={18} color={anonymous ? colors.primary : colors.textMuted} />
            <Text style={[styles.anonText, anonymous && { color: colors.primary }]}>익명</Text>
          </Pressable>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={user ? '따뜻한 댓글을 남겨주세요' : '로그인하고 댓글을 남겨보세요'}
            placeholderTextColor={colors.textMuted}
            onFocus={() => !user && requireLogin()}
            multiline
            maxLength={1000}
            style={styles.input}
          />
          <Pressable
            onPress={send}
            disabled={sending || !text.trim()}
            style={[styles.sendBtn, (sending || !text.trim()) && { opacity: 0.4 }]}
            accessibilityLabel="댓글 등록">
            {sending ? <ActivityIndicator color={colors.white} size="small" /> : <Ionicons name="arrow-up" size={20} color={colors.white} />}
          </Pressable>
        </View>
      </View>

      <OptionsSheet visible={!!menu} options={menu ? menuOptions(menu) : []} onClose={() => setMenu(null)} />
      <OptionsSheet
        visible={!!reportTarget}
        title="신고 사유를 골라주세요"
        options={REPORT_REASONS.map((reason) => ({
          label: reason,
          icon: 'alert-circle-outline' as const,
          onPress: () =>
            reportTarget &&
            run(async () => {
              await community.report({ targetType: reportTarget.type, targetId: reportTarget.id, reason });
              toast('신고가 접수됐어요. 운영팀이 24시간 안에 검토해요.');
            }),
        }))}
        onClose={() => setReportTarget(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 24 },
  inner: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', gap: 10 },
  postCard: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 18, gap: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  author: { fontSize: 13, fontWeight: '700', color: colors.textSub },
  actionRow: { flexDirection: 'row', marginTop: 12 },
  likeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  likeBtnActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  likeText: { fontSize: 14, fontWeight: '700', color: colors.textSub },
  comment: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 6 },
  commentHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  inputBar: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, backgroundColor: colors.card, paddingTop: 8 },
  inputInner: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  anonToggle: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 40 },
  anonText: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 15,
    color: colors.text,
  },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
