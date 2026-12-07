import { Badge } from './ui';
import { dueLabel } from '../lib/date';
import type { Priority, Task } from '../lib/types';
import { AlertCircle, Clock } from 'lucide-react';

export function PriorityBadge({ p }: { p: Priority }) {
  const map = { high: ['red', 'High'], medium: ['amber', 'Medium'], low: ['green', 'Low'] } as const;
  return <Badge tone={map[p][0]}>{map[p][1]}</Badge>;
}

export function DueBadge({ task }: { task: Task }) {
  if (task.completed) return <Badge tone="green">Done</Badge>;
  const d = dueLabel(task.dueDate);
  const tone = d.tone === 'overdue' ? 'red' : d.tone === 'today' ? 'amber' : d.tone === 'soon' ? 'purple' : 'gray';
  return (
    <Badge tone={tone}>
      {d.tone === 'overdue' ? <AlertCircle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
      {d.text}
      {task.dueTime && d.tone !== 'overdue' ? ` · ${formatTime(task.dueTime)}` : ''}
    </Badge>
  );
}

export function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function taskProgress(t: Task) {
  if (t.completed) return 100;
  if (!t.subtasks.length) return 0;
  return Math.round((t.subtasks.filter((s) => s.done).length / t.subtasks.length) * 100);
}
