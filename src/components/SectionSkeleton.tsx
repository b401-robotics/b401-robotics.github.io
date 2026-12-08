type SectionSkeletonProps = {
  /** Accessible loading label announced via aria-label. */
  label?: string;
  /** Number of placeholder cards in the grid. */
  cards?: number;
};

/**
 * Layout-shaped loading placeholder used by Suspense fallbacks and by
 * LazyMount while a deferred section is not yet in the viewport.
 */
export function SectionSkeleton({
  label = "Loading section",
  cards = 6,
}: SectionSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
      className="section-padding"
    >
      <div className="max-w-[85rem] w-full mx-auto" aria-hidden="true">
        <div className="mb-10 md:mb-16 flex flex-col gap-4 border-b border-hairline pb-8 md:pb-10 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3 max-w-2xl w-full">
            <div className="skeleton h-10 md:h-14 w-3/4" />
            <div className="skeleton h-10 md:h-14 w-1/2" />
          </div>
          <div className="space-y-2 max-w-xl w-full">
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-5/6" />
            <div className="skeleton h-4 w-2/3" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {Array.from({ length: cards }).map((_, i) => (
            <div key={i} className="surface p-6 space-y-4">
              <div className="skeleton h-40 w-full" />
              <div className="skeleton h-4 w-3/4" />
              <div className="skeleton h-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}