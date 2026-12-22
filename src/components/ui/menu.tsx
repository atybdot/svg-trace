"use client";

import { Menu } from "@base-ui/react/menu";
import { cn } from "cn";
import type { ReactNode } from "react";

import { buttonVariants } from "./button";
import { CheckIcon } from "./icons";

export interface MenuOption {
  value: string;
  label: string;
}

interface DropdownMenuProps {
  ariaLabel: string;
  trigger: ReactNode;
  value: string;
  items: MenuOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  wide?: boolean;
}

export function DropdownMenu({
  ariaLabel,
  trigger,
  value,
  items,
  onChange,
  disabled = false,
  wide = false,
}: DropdownMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={ariaLabel}
        disabled={disabled}
        className={cn(
          buttonVariants({ variant: "ghost", size: wide ? "sm" : "icon" }),
          wide && "w-16 justify-center sm:w-40",
        )}
      >
        {trigger}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={6} align="end" className="z-50 outline-none">
          <Menu.Popup
            data-slot="menu-popup"
            className="min-w-36 rounded-ctl border border-border bg-popover p-1 text-sm text-popover-foreground outline-none"
          >
            {items.map((item) => (
              <Menu.Item
                key={item.value}
                onClick={() => onChange(item.value)}
                className="flex cursor-default items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-sm outline-none select-none data-highlighted:bg-secondary data-selected:font-medium"
              >
                <span>{item.label}</span>
                {item.value === value ? <CheckIcon className="size-3.5 text-primary" /> : null}
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
