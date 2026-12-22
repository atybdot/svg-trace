"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";
import { cn } from "cn";

import { CheckIcon, ChevronDownIcon } from "@/components/ui/icons";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps {
  label?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  compact?: boolean;
}

export function SelectField({
  label,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder,
  className,
  compact = false,
}: SelectFieldProps) {
  const items = options.map((option) => ({ value: option.value, label: option.label }));

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      {label ? <span className="text-xs font-medium text-foreground">{label}</span> : null}
      <SelectPrimitive.Root
        items={items}
        value={value}
        onValueChange={(next) => {
          if (typeof next === "string") {
            onChange(next);
          }
        }}
      >
        <SelectPrimitive.Trigger
          aria-label={label ?? ariaLabel}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-ctl border border-border bg-control text-sm text-foreground outline-none transition-colors hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 data-[popup-open]:border-ring",
            compact ? "h-8 gap-1.5 pr-2 pl-3 text-xs" : "h-9 px-3",
          )}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon data-slot="select-icon" className="flex items-center">
            <ChevronDownIcon className={compact ? "size-3.5" : "size-4"} />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Positioner sideOffset={6} className="z-50 outline-none">
            <SelectPrimitive.Popup
              data-slot="select-popup"
              data-lenis-prevent
              className="max-h-72 min-w-[var(--anchor-width)] overflow-y-auto rounded-ctl border border-border bg-popover p-1 text-sm text-popover-foreground outline-none"
            >
              <SelectPrimitive.List>
                {options.map((option) => (
                  <SelectPrimitive.Item
                    key={option.value}
                    value={option.value}
                    className="flex cursor-default items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-sm outline-none select-none data-highlighted:bg-secondary data-selected:font-medium"
                  >
                    <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                    <SelectPrimitive.ItemIndicator className="flex items-center text-primary">
                      <CheckIcon className="size-3.5" />
                    </SelectPrimitive.ItemIndicator>
                  </SelectPrimitive.Item>
                ))}
              </SelectPrimitive.List>
            </SelectPrimitive.Popup>
          </SelectPrimitive.Positioner>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  );
}
