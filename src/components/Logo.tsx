/**
 * One node branching into two paths: "which way does this problem go?".
 * Drawn in currentColor with no intrinsic size so it inherits the surrounding
 * text colour and cap height.
 */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 4.5v5.5a3 3 0 0 0 3 3h8a3 3 0 0 1 3 3v3.5" />
      <path d="M5 13v6.5" />
      <circle cx="5" cy="3.5" r="2" fill="currentColor" stroke="none" />
      <circle cx="5" cy="20.5" r="2" />
      <circle cx="19" cy="20.5" r="2" />
    </svg>
  );
}
