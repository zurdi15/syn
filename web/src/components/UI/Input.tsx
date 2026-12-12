import { type ComponentProps } from "react";

import { cn } from "@utils/Styles";

function Input({ className, error, type, ...props }: ComponentProps<"input"> & { error?: boolean }) {
    return (
        <input
            type={type}
            aria-invalid={error || undefined}
            data-slot="input"
            className={cn(
                "h-11 w-full min-w-0 rounded-md border border-input bg-muted px-3 text-base transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
                "focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30",
                "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
                className,
            )}
            {...props}
        />
    );
}

export { Input };
