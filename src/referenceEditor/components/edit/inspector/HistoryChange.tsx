import { memo, useMemo } from 'react';
import { wordDiff } from '../../../domain/wordDiff';

export default memo(function HistoryChange({ before, after }: { before: string; after: string }) {
  const diff = useMemo(() => wordDiff(before, after), [before, after]);
  return <div className="history-change-blocks">
    <div className="history-change-block history-change-block--before"><strong>Before</strong><p>{diff.before.map((part, i) => part.changed ? <del key={i}>{part.text}</del> : part.text)}</p></div>
    <div className="history-change-block history-change-block--after"><strong>After</strong><p>{diff.after.map((part, i) => part.changed ? <ins key={i}>{part.text}</ins> : part.text)}</p></div>
  </div>;
});
