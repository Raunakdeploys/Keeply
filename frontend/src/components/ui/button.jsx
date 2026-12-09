import { isValidElement } from "react";
import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-transparent text-sm font-medium whitespace-nowrap transition-all duration-150 outline-none select-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/50 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[#1d1d1f] text-white hover:bg-[#323236]",
        primary: "bg-[#0071e3] text-white hover:bg-[#0077ed]",
        light: "bg-white text-[#1d1d1f] hover:bg-[#f5f5f7]",
        outline: "border-black/10 bg-white text-[#1d1d1f] hover:bg-[#f5f5f7]",
        ghost: "bg-transparent text-[#6e6e73] hover:bg-black/[0.05] hover:text-[#1d1d1f]",
        destructive: "bg-[#fee2e2] text-[#b91c1c] hover:bg-[#fecaca]",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-8.5 px-4 text-xs",
        lg: "h-11 px-6 text-sm",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({ className, variant = "default", size = "default", nativeButton, render, ...props }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      render={render}
      nativeButton={
        nativeButton ?? (render == null || (isValidElement(render) && render.type === "button"))
      }
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
