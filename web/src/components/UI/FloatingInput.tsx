import { type ComponentProps, useId } from "react";

import { cn } from "@utils/Styles";

interface FloatingInputProps extends ComponentProps<"input"> {
    label: string;
    error?: boolean;
}

function FloatingInput({ className, error, label, ref, ...props }: Readonly<FloatingInputProps>) {
    const id = useId();
    const inputId = props.id ?? id;

    return (
        <div className="flex w-full flex-col gap-1.5 text-left">
            <label htmlFor={inputId} className={cn("text-sm font-medium", error && "text-destructive")}>
                {label}
            </label>
            <input
                ref={ref}
                aria-invalid={error}
                data-slot="floating-input"
                className={cn(
                    "h-11 w-full rounded-md border border-input bg-muted px-3 text-base outline-none transition-colors",
                    "focus:border-primary focus:ring-2 focus:ring-primary/30",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                    error && "border-destructive focus:border-destructive focus:ring-destructive/30",
                    className,
                )}
                {...props}
                id={inputId}
            />
        </div>
    );
}

export { FloatingInput };
