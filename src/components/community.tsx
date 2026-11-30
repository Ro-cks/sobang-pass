import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { timeAgo } from '@/lib/date';
import type { Post } from '@/services/community';
import { colors, radius, shadow, type } from '@/theme';

export function PostCard({ post, onPress }: { post: Post; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}>
      <Text style={type.h3} numberOfLines={1}>
        {post.title}
      </Text>
      <Text style={type.bodySub} numberOfLines={2}>
        {post.body}
      </Text>
      <PostMeta post={post} />
    </Pressable>
  );
}

export function PostMeta({ post }: { post: Post }) {
  return (
    <View style={styles.meta}>
      <Text style={styles.author}>{post.authorName}</Text>
      {post.isMine ? <Text style={styles.mine}>내 글</Text> : null}
      <Text style={type.caption}>· {timeAgo(post.createdAt)}</Text>
      <View style={{ flex: 1 }} />
      <Ionicons name={post.likedByMe ? 'heart' : 'heart-outline'} size={14} color={post.likedByMe ? colors.primary : colors.textMuted} />
      <Text style={type.caption}>{post.likeCount}</Text>
      <Ionicons name="chatbubble-outline" size={14} color={colors.textMuted} style={{ marginLeft: 6 }} />
      <Text style={type.caption}>{post.commentCount}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 6,
    ...shadow,
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  author: { fontSize: 12, fontWeight: '700', color: colors.textSub },
  mine: { fontSize: 11, fontWeight: '700', color: colors.primary, marginLeft: 2 },
});
