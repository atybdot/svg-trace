import { cn } from "cn";
import type { ReactNode } from "react";

import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

const CONTROL =
  "h-9 w-full rounded-ctl border border-border bg-control px-3 text-sm text-foreground outline-none transition-[border-color,box-shadow] duration-150 ease-out-strong hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30";

interface NumberFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  unit: string;
  min?: number;
  step?: number;
}

export function NumberField({
  label,
  value,
  onChange,
  placeholder,
  unit,
  min = 0,
  step = 1,
}: NumberFieldProps) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-xs font-medium text-foreground">{label}</span>
        <span className="font-mono text-xs text-muted-foreground">{unit}</span>
      </span>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        min={min}
        step={step}
        className={cn(CONTROL, "mt-1.5 font-mono text-xs tabular-nums")}
      />
    </label>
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
}

export function RangeField({
  label,
  value,
  min,
  max,
  step = 1,
  format = String,
  onChange,
}: RangeFieldProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-xs font-medium text-foreground">{label}</span>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {format(value)}
        </span>
      </div>
      <div className="mt-3">
        <Slider
          ariaLabel={label}
          value={[value]}
          min={min}
          max={max}
          step={step}
          onValueChange={(next) => {
            const number = Array.isArray(next) ? next[0] : next;
            onChange(number);
          }}
          className="w-full"
        />
      </div>
    </div>
  );
}

interface ToggleFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function ToggleField({ label, checked, onChange }: ToggleFieldProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-xs font-medium text-foreground">{label}</span>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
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
          "absolute inset-0 flex items-center justify-center transition-[opacity,transform] duration-150 ease-out-strong",
          swapped ? "scale-75 opacity-0" : "scale-100 opacity-100",
        )}
      >
        {first}
      </span>
      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center transition-[opacity,transform] duration-150 ease-out-strong",
          swapped ? "scale-100 opacity-100" : "scale-75 opacity-0",
        )}
      >
        {second}
      </span>
    </span>
  );
}
