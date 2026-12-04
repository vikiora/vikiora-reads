export function BookCover({ src, title, priority = false, className = "" }: { src: string | null; title: string; priority?: boolean; className?: string }) {
  return (
    <div className={`aspect-[2/3] overflow-hidden rounded-md bg-secondary shadow-book ${className}`}>
      {src ? (
        <img
          src={src}
          alt={`Cover of ${title}`}
          className="size-full object-cover"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          width={400}
          height={600}
        />
      ) : (
        <div className="flex size-full items-center justify-center p-4 text-center font-serif text-lg text-secondary-foreground">
          {title}
        </div>
      )}
    </div>
  );
}
