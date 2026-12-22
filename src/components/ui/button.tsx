import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-1.5 rounded-ctl border border-transparent text-sm font-medium whitespace-nowrap transition-[background-color,color,border-color,box-shadow] duration-150 ease-out-strong outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "text-muted-foreground hover:bg-secondary hover:text-foreground",
        outline: "border-border bg-background hover:bg-secondary hover:text-foreground",
        destructive: "bg-destructive/10 text-destructive hover:bg-destructive/15",
        link: "text-primary underline-offset-4 hover:underline",
        bare: "text-muted-foreground hover:bg-transparent hover:text-foreground",
        dropzone:
          "border-dashed border-border bg-transparent font-normal text-foreground hover:bg-secondary/40 data-[dragging=true]:border-ring data-[dragging=true]:bg-secondary",
      },
      size: {
        default: "h-11 px-4",
        sm: "h-9 px-3 text-[0.8125rem]",
        xs: "h-7 px-2 text-xs",
        lg: "h-12 px-5",
        icon: "size-9",
        round: "size-9 cursor-ew-resize touch-none rounded-full",
        swatch: "size-7 rounded-full p-0",
        "icon-sm": "size-8",
        "icon-xs": "size-7",
        row: "h-auto w-full justify-start gap-2 px-2 py-1.5 text-xs",
        grip: "h-5 w-full gap-0 rounded-full px-0 hover:bg-transparent",
        drop: "h-auto w-full max-w-md flex-col gap-0 rounded-box px-6 py-10 text-center",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
