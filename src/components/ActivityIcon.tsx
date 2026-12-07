import { Wind, Footprints, PenLine, Timer, Dumbbell, Users, Music, Coffee, Sparkles, ListChecks } from 'lucide-react';
import type { Activity } from '../lib/recommend';

const MAP = { wind: Wind, footprints: Footprints, pen: PenLine, timer: Timer, dumbbell: Dumbbell, users: Users, music: Music, coffee: Coffee, sparkles: Sparkles, list: ListChecks };

export function ActivityIcon({ name, className = 'h-5 w-5' }: { name: Activity['icon']; className?: string }) {
  const I = MAP[name];
  return <I className={className} aria-hidden />;
}
