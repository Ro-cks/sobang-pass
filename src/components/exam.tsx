import { Text, View } from 'react-native';

import { getSubject } from '@/content';
import { scoreOf } from '@/lib/examScore';
import type { ExamRecord } from '@/stores/study';
import { colors, type } from '@/theme';

export function ExamSummaryLine({ exam }: { exam: ExamRecord }) {
  const result = scoreOf(exam);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={type.h3}>{exam.subjectIds.map((id) => getSubject(id)?.shortName).join(' · ')}</Text>
        <Text style={type.caption}>
          {new Date(exam.createdAt).toLocaleDateString('ko-KR')} · {result.correct}/{result.total}문항 맞힘
        </Text>
      </View>
      <Text style={{ fontSize: 24, fontWeight: '800', color: result.passed ? colors.success : colors.text }}>
        {result.average}점
      </Text>
    </View>
  );
}
