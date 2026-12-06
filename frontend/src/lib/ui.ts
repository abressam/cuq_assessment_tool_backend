// Small presentation helpers shared by pages.

const BOT_COLORS = ['#2F5BEA', '#E8603C', '#12917B', '#8A4FD8', '#C28A0E', '#D13D7A'];

/** A stable colour per chatbot id, for avatars. */
export function botColor(id: number): string {
  return BOT_COLORS[(id - 1 + BOT_COLORS.length) % BOT_COLORS.length];
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Series colours for charts (same order as the study's chatbots). */
export const SERIES = ['var(--c1)', 'var(--c2)', 'var(--c3)'];
