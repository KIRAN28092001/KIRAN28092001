/* eslint-disable @next/next/no-img-element */
import { Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

export function ToolImage({ src, alt, className }: { src: string | null | undefined; alt: string; className?: string }) {
  return (
    <div className={cn("flex items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-cream to-brand-cream-light dark:from-zinc-800 dark:to-zinc-900", className)}>
      {src ? <img src={src} alt={alt} loading="lazy" className="h-full w-full object-contain p-2" /> : <span className="flex h-full w-full items-center justify-center text-zinc-400" title="No photo"><Wrench className="h-1/3 max-h-10 min-h-4 w-1/3 min-w-4 max-w-10" aria-hidden /><span className="sr-only">No photo</span></span>}
    </div>
  );
}
