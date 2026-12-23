import { useState } from "react";
import { ShieldCheck } from "lucide-react";

interface StudioImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function StudioImage({
  src,
  alt,
  className = "",
  fallbackTitle = "Excllusive Estética Automotiva",
}: StudioImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 border border-zinc-800 p-6 text-center ${className}`}
      >
        <ShieldCheck className="w-8 h-8 text-[#F5B800] mb-3" aria-hidden="true" />
        <span className="text-sm font-medium text-zinc-200">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
