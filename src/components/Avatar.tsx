/**
 * Identity mark for a profile. Generated from the user id rather than uploaded:
 * the same account always gets the same hue, and there is no image to store or
 * moderate.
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

type Props = { id: string; name: string; size?: number };

export function Avatar({ id, name, size = 44 }: Props) {
  // Fixed lightness/saturation keeps every generated colour inside the muted
  // range the rest of the palette lives in.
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
        fill="var(--color-bright)"
        fontFamily="var(--font-mono)"
        fontSize="17"
        fontWeight="500"
      >
        {initials(name)}
      </text>
    </svg>
  );
}
