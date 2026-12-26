import { useMemo } from 'react';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Returns a function that formats an ISO date as a relative
 * timestamp ("just now", "5m", "3h", "2d", or a short date).
 */
export default function useTimeAgo() {
  return useMemo(() => {
    return (value) => {
      if (!value) return '';
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return '';

      const diff = Date.now() - date.getTime();
      if (diff < MINUTE) return 'just now';
      if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m`;
      if (diff < DAY) return `${Math.floor(diff / HOUR)}h`;
      if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}d`;

      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
      });
    };
  }, []);
}

/** Full, human readable timestamp for tooltips. */
export const formatFullDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};
