import { cva, type VariantProps } from "class-variance-authority";
import { type ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-150 ease-out disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 min-h-11 px-4 text-sm",
  {
    variants: {
      variant: {
        primary: "bg-fg text-bg hover:bg-accent-fg",
        accent: "bg-accent text-accent-fg hover:brightness-110",
        ghost: "bg-transparent text-fg hover:bg-raised",
        outline: "border border-border-strong bg-surface text-fg hover:bg-raised",
        danger: "bg-danger text-accent-fg hover:brightness-110",
      },
      size: {
        md: "min-h-11 px-4 text-sm",
        sm: "min-h-9 px-3 text-xs",
        lg: "min-h-12 px-5 text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>
>(function Button({ className, variant, size, ...props }, ref) {
  return (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  );
});
