import React, { useMemo } from 'react';
import { View } from 'react-native';
import { Text } from './LocalizedText';
import type { Tree } from './engine';
import { focusReview, trainFocusPredictor } from './focusPredictor';
import { Card, u } from './ui';

export function FocusInsights({ trees, tags, now }: { trees: readonly Tree[]; tags: readonly string[]; now: number }) {
  const model = useMemo(() => trainFocusPredictor(trees, now, tags), [trees, tags, Math.floor(now / 60_000)]);
  const week = useMemo(() => focusReview(trees, now, 'week'), [trees, Math.floor(now / 60_000)]);
  const month = useMemo(() => focusReview(trees, now, 'month'), [trees, Math.floor(now / 60_000)]);
  const choice = model.recommendation;
  const slot = choice ? new Date(choice.nextAt).toLocaleString(undefined, { weekday: 'long', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  return <>
    <Card><Text style={u.h2}>Your next focus plan</Text>
      {choice ? <><Text style={u.body}>{`Try ${choice.minutes} minutes of ${choice.tag} on ${slot}.`}</Text>
        <Text style={u.muted}>{`Estimated completion chance for this intention and starting time across sessions of varying lengths: ${Math.round(choice.probability*100)}% · ${choice.confidence} evidence · ${model.count} recent sessions. This is a personal pattern, not a guarantee.`}</Text></>
        : <Text style={u.body}>{`Start with ${model.suggestedMinutes} minutes at a time. A personal time suggestion appears after at least five sessions and three completions for your current intentions.`}</Text>}
      <Text style={u.muted}>Calculated on this device from your last 90 days of sessions. Your journal text does not train the prediction.</Text>
    </Card>
    {[week,month].map(review => <Card key={review.period}><Text style={u.h2}>{review.period === 'week' ? 'This week in your journal' : 'This month in your journal'}</Text>
      <Text style={u.body}>{`${review.minutes} focused minutes · ${review.completed} of ${review.sessions} sessions completed`}</Text>
      <Text style={u.muted}>{review.priorMinutes ? `${review.minutes - review.priorMinutes >= 0 ? '+' : ''}${review.minutes - review.priorMinutes} minutes so far versus the entire previous ${review.period}.` : `No completed minutes in the previous ${review.period} to compare.`}</Text>
      {review.notes.length ? <View accessibilityRole="summary"><Text style={u.small}>Recent reflections</Text>{review.notes.map((note,i)=><Text verbatim key={i} style={u.body}>{note}</Text>)}</View> : <Text style={u.muted}>No written reflections in this period yet. Add a note after a session to review it here.</Text>}
    </Card>)}
  </>;
}
