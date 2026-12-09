import { cn } from "@/lib/utils";

function Input({ className, type = "text", ...props }) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-xl border border-black/10 bg-[#f5f5f7]/70 px-3.5 py-2 text-sm text-[#1d1d1f] placeholder:text-[#86868b] transition-colors outline-none focus:bg-white focus-visible:border-[#0071e3] focus-visible:ring-3 focus-visible:ring-[#0071e3]/15 disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export { Input };
