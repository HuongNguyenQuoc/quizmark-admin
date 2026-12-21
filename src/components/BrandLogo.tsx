interface BrandLogoProps {
  size?: "sm" | "lg";
}

export function BrandLogo({ size = "sm" }: BrandLogoProps) {
  const box = size === "lg" ? "w-12 h-12 rounded-2xl" : "w-9 h-9 rounded-xl";
  const iconDim = size === "lg" ? "w-7 h-7" : "w-5 h-5";

  return (
    <div
      className={`${box} qm-logo-glow shrink-0 inline-flex items-center justify-center bg-gradient-to-br from-[#0F4B8C] via-[#1565C0] to-[#38BDF8]`}
    >
      <svg className={iconDim} viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="4" y="3" width="17" height="22" rx="3.5" fill="white" fillOpacity="0.96" />
        <circle cx="9.2" cy="9.2" r="1.7" fill="#1565C0" />
        <rect x="12.5" y="8" width="5.5" height="2.4" rx="1.2" fill="#CBD5E1" />
        <circle cx="9.2" cy="14.5" r="1.7" fill="#10B981" />
        <rect x="12.5" y="13.3" width="5.5" height="2.4" rx="1.2" fill="#CBD5E1" />
        <circle cx="9.2" cy="19.8" r="1.7" fill="#94A3B8" />
        <rect x="12.5" y="18.6" width="4" height="2.4" rx="1.2" fill="#CBD5E1" />
        <circle cx="20.5" cy="19.5" r="5.5" fill="#10B981" stroke="#0F4B8C" strokeWidth="1.6" />
        <path
          d="M18.1 19.6L19.7 21.2L23 17.8"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function BrandWordmark({ size = "sm" }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-2 min-w-0">
      <span
        className={`${
          size === "lg" ? "text-2xl" : "text-[17px]"
        } font-extrabold tracking-tight qm-wordmark leading-none`}
      >
        QuizMark
      </span>
      <span
        className={`${
          size === "lg" ? "px-2 py-0.5 rounded-md" : "px-1.5 py-0.5 rounded"
        } text-[10px] font-bold tracking-wider uppercase bg-[#1565C0]/12 text-[#1565C0] dark:bg-sky-400/15 dark:text-sky-400 leading-none`}
      >
        Admin
      </span>
    </div>
  );
}
