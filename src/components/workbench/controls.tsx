import { cn } from "cn";
import type { ReactNode } from "react";

import { Slider } from "@/components/ui/slider";

const CONTROL =
  "h-9 w-full rounded-ctl border border-border bg-control px-3 text-sm text-foreground outline-none transition-[border-color,box-shadow] duration-150 ease-out-strong hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:opacity-50";

interface NumberFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  unit: string;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}

export function NumberField({
  label,
  value,
  onChange,
  placeholder,
  unit,
  min = 0,
  max,
  step = 1,
  disabled = false,
}: NumberFieldProps) {
  return (
    <div className="relative w-full">
      <input
        type="number"
        inputMode="numeric"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        className={cn(CONTROL, "pr-12 font-mono text-xs tabular-nums")}
      />
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-mono text-xs text-muted-foreground">
        {unit}
      </span>
    </div>
  );
}

interface RangeFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function RangeField({
  label,
  value,
  min,
  max,
  step = 1,
  format = String,
  onChange,
  disabled = false,
}: RangeFieldProps) {
  return (
    <div className="flex w-full items-center gap-3">
      <div className="min-w-0 flex-1">
        <Slider
          ariaLabel={label}
          value={[value]}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onValueChange={(next) => {
            const number = Array.isArray(next) ? next[0] : next;
            onChange(number);
          }}
          className="w-full"
        />
      </div>
      <span className="w-16 shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums">
        {format(value)}
      </span>
    </div>
  );
}

export function IconSwap({
  swapped,
  first,
  second,
}: {
  swapped: boolean;
  first: ReactNode;
  second: ReactNode;
}) {
  return (
    <span className="relative flex size-4 items-center justify-center" aria-hidden="true">
      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center transition-opacity duration-150 ease-out-strong",
          swapped ? "opacity-0" : "opacity-100",
        )}
      >
        {first}
      </span>
      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center transition-opacity duration-150 ease-out-strong",
          swapped ? "opacity-100" : "opacity-0",
        )}
      >
        {second}
      </span>
    </span>
  );
}
