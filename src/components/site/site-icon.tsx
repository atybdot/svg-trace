import type { ComponentType } from "react";
import type { IconProps } from "reicon-react";
import Feather from "reicon-react/icons/Feather";
import Palette from "reicon-react/icons/Palette";
import PictureFrame from "reicon-react/icons/PictureFrame";

const ICONS = {
  feather: Feather,
  palette: Palette,
  pictureframe: PictureFrame,
} satisfies Record<string, ComponentType<IconProps>>;

export type SiteIconName = keyof typeof ICONS;

interface SiteIconProps {
  name: SiteIconName;
  className?: string;
}

export function SiteIcon({ name, className }: SiteIconProps) {
  const Icon = ICONS[name];
  return (
    <Icon weight="Outline" size={20} aria-hidden="true" focusable="false" className={className} />
  );
}
