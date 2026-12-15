import type { Component } from 'svelte';

export interface LabelledValue {
  id: string;
  label: string;
  value: number | string;
  unit?: string;
  wide?: boolean;
}
export interface Frame {
  id: string;
  label: string;
  summary: string;
  values: readonly LabelledValue[];
  recordedDate?: string;
  observedAt?: string;
  note?: { title: string; text: string };
}
export interface Capture extends Frame { observedAt: string }
export interface Scenario {
  id: string;
  name: string;
  kicker: string;
  title: string;
  description: string;
  recordTitle: string;
  guide: string;
  offlineLabel: string;
  offlineFrame?: Frame;
  recordings?: readonly Frame[];
  Illustration?: Component<{ frame: Frame }>;
  Detail?: Component<{ frame: Frame }>;
  parseCapture: (raw: unknown, now: number) => Capture;
}

export function captureTime(value: unknown, now: number): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) throw new Error('Invalid capture time');
  const captured = Date.parse(value);
  if (!Number.isFinite(captured) || new Date(captured).toISOString() !== value || captured - now > 5_000) throw new Error('Invalid capture time');
  return value;
}
export function freshness(snapshot: { observedAt: string }, now: number): 'fresh' | 'stale' {
  return now - Date.parse(snapshot.observedAt) > 90_000 ? 'stale' : 'fresh';
}
