import { useDialog } from "../hooks/useDialog";

interface FacilityModalProps {
  facility: {
    name: string;
    category: string;
    room?: string;
    image?: string;
    description: string;
  };
  onClose: () => void;
}

export function FacilityModal({ facility, onClose }: FacilityModalProps) {
  const modalRef = useDialog(onClose);

  return (
    <dialog
      ref={modalRef}
      aria-labelledby="facility-modal-title"
      closedby="any"
      className="m-auto w-full max-w-4xl max-h-[90vh] surface-raised overflow-hidden flex flex-col shadow-2xl p-0 fg animate-fade-in"
      style={{ animationDuration: "0.15s", animationDelay: "0s" }}
    >
      {/* Close Button */}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 z-10 w-11 h-11 flex items-center justify-center bg-zinc-900/80 hover:bg-zinc-900 text-white border border-white/20 backdrop-blur-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        aria-label="Close dialog"
      >
        <svg aria-hidden="true" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Large image */}
      <div className="w-full aspect-video bg-zinc-100 dark:bg-white/5 shrink-0">
        {facility.image ? (
          <img
            src={facility.image}
            alt={facility.name}
            width={960}
            height={540}
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center fg-meta text-sm">
            No image
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-6 sm:p-8 overflow-y-auto scrollbar-fade">
        <p className="kicker mb-2">
          {[facility.category, facility.room].filter(Boolean).join(" · ")}
        </p>
        <h3 id="facility-modal-title" className="font-display font-bold text-xl md:text-2xl lg:text-3xl fg leading-tight mb-4">
          {facility.name}
        </h3>
        <p className="fg-muted text-sm md:text-base leading-relaxed">
          {facility.description}
        </p>
      </div>
    </dialog>
  );
}
