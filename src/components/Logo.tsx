export function LogoMark({ className = "h-9 w-auto" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 58"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left forest-green wing of the V */}
      <path
        d="M4 13.5C12.5 13.5 18.5 15.8 23.2 23.5L36.4 45.2L29.6 54.5C27.9 56.5 25.2 56.5 23.5 54.3L4 13.5Z"
        fill="#13422B"
      />
      {/* Top fanning amber page */}
      <path
        d="M32.5 47.2C38.5 29.5 51.5 13.5 72.5 8.5C71.2 18.8 68.4 26.8 65.8 32.5C52.5 34.5 41.2 40.2 32.5 47.2Z"
        fill="#E08819"
      />
      {/* Second layered amber page */}
      <path
        d="M35.5 48.2C45.2 38.8 56.8 34.2 70.6 33.4C72.8 26.8 74.5 19.8 75.6 13.8L81.4 14.8C80.1 23.2 77.9 32.4 74.8 40.4C60.2 38.8 46.8 42.1 35.5 48.2Z"
        fill="#D47914"
      />
      {/* Third outer warm-ochre page edge */}
      <path
        d="M78.2 42.2C80.6 35.5 82.6 27.6 83.8 20.8L87.5 22.2C86.2 30.2 84.1 37.8 81.4 44.5L78.2 42.2Z"
        fill="#C46610"
      />
      {/* Lower sweeping forest-green book cover / right base of V */}
      <path
        d="M29.4 55.2L36.2 46.4C48.5 38.4 63.4 37.2 78.6 43.2L79.8 46.2C64.6 41.8 50.8 44.5 39.2 55.2H29.4Z"
        fill="#13422B"
      />
    </svg>
  );
}

export function BrandLogo({
  showTagline = false,
  size = "md",
  className = "",
}: {
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const iconSize = size === "lg" ? "h-11 w-auto" : size === "sm" ? "h-7 w-auto" : "h-9 w-auto";
  const textSize = size === "lg" ? "text-2xl" : size === "sm" ? "text-lg" : "text-[1.45rem]";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className={iconSize} />
      <span className="flex flex-col leading-none">
        <span className={`font-serif font-semibold tracking-tight ${textSize}`}>
          <span className="text-[#13422B] dark:text-[#7bc49d]">Vikiora</span>{" "}
          <span className="text-[#D47D17] dark:text-[#f0a542]">Reads</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-[0.7rem] font-medium tracking-wide text-[#13422B]/80 dark:text-foreground/75">
            Read More. Discover More.
          </span>
        )}
      </span>
    </span>
  );
}
