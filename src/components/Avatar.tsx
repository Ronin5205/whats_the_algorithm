/**
 * Identity mark for a profile: the uploaded image when there is one, otherwise
 * initials on a hue derived from the user id, so every account has a stable
 * mark without needing to upload anything.
 */
function hue(seed: string): number {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  return hash;
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/).slice(0, 2);
  const letters = words.map((word) => word[0]).join("");
  return (letters || "?").toUpperCase();
}

type Props = { id: string; name: string; url?: string | null; size?: number };

export function Avatar({ id, name, url, size = 44 }: Props) {
  if (url) {
    return (
      <img
        src={url}
        alt={`${name}'s avatar`}
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }

  // Fixed lightness/saturation keeps every generated colour inside the muted
  // range the rest of the palette lives in. It stays dark under the light
  // theme too -- a coloured badge, like every other avatar mark -- which is
  // why the initials use --color-avatar-ink rather than the page's text.
  const background = `hsl(${hue(id)} 22% 32%)`;

  return (
    <svg
      viewBox="0 0 44 44"
      width={size}
      height={size}
      role="img"
      aria-label={`${name}'s avatar`}
      className="shrink-0 rounded-full"
    >
      <rect width="44" height="44" rx="22" fill={background} />
      <text
        x="22"
        y="22"
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--color-avatar-ink)"
        fontFamily="var(--font-mono)"
        fontSize="17"
        fontWeight="500"
      >
        {initials(name)}
      </text>
    </svg>
  );
}
