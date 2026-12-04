export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" className="fill-primary" />
      <path d="M8 9h4.2l3.8 10.5L19.8 9H24l-6 15h-4z" className="fill-primary-foreground" />
    </svg>
  );
}
