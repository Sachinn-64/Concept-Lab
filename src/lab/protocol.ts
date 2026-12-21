import type { Setup } from './model';
export type Command =
  | { type: 'configure'; setup: Setup; playing: boolean; speed: number; active: boolean }
  | { type: 'seek'; fraction: number };
export type Notice = { type: 'ready' } | { type: 'progress'; fraction: number };
export function parseNotice(data: unknown): Notice | null {
  if (typeof data !== 'string' || data.length > 180) return null;
  try {
    const msg = JSON.parse(data);
    if (msg?.type === 'ready') return {type:'ready'};
    if (msg?.type === 'progress' && Number.isFinite(msg.fraction) && msg.fraction >= 0 && msg.fraction <= 1)
      return {type: 'progress', fraction:msg.fraction};
  } catch { /* Unknown WebView messages are ignored. */ }
  return null;
}
