/**
 * Avatar showing the profile picture when available,
 * otherwise a colored initials fallback (the "default avatar").
 */
const COLORS = ['#4f6ef7', '#12b886', '#f76707', '#e64980', '#7048e8', '#0b7285', '#c2255c'];

function hashString(str = '') {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export default function Avatar({ user, username, size = 40, className = '' }) {
  const name = user?.username || username || '?';
  const picture = user?.profilePicture;
  const color = COLORS[hashString(name) % COLORS.length];
  const initials = name.slice(0, 2).toUpperCase();

  if (picture) {
    return (
      <img
        src={picture}
        alt={`${name}'s avatar`}
        className={`avatar ${className}`}
        style={{ width: size, height: size }}
        loading="lazy"
      />
    );
  }

  return (
    <span
      className={`avatar avatar--fallback ${className}`}
      style={{ width: size, height: size, background: color, fontSize: size * 0.4 }}
      aria-label={`${name}'s avatar`}
    >
      {initials}
    </span>
  );
}
