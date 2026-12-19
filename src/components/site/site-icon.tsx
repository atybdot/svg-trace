import type { ComponentType } from "react";
import type { IconProps } from "reicon-react";
import ArrowUpRight from "reicon-react/icons/ArrowUpRight";
import BookOpen from "reicon-react/icons/BookOpen";
import BrowserCode from "reicon-react/icons/BrowserCode";
import CloseCircle from "reicon-react/icons/CloseCircle";
import Code from "reicon-react/icons/Code";
import Cpu from "reicon-react/icons/Cpu";
import Feather from "reicon-react/icons/Feather";
import Github from "reicon-react/icons/Github";
import Image from "reicon-react/icons/Image";
import MagicWand from "reicon-react/icons/MagicWand";
import MessageQuestion from "reicon-react/icons/MessageQuestion";
import Paintbrush from "reicon-react/icons/Paintbrush";
import Palette from "reicon-react/icons/Palette";
import PictureFrame from "reicon-react/icons/PictureFrame";
import ShieldCheck from "reicon-react/icons/ShieldCheck";
import Sparkles from "reicon-react/icons/Sparkles";

const ICONS = {
  arrowupright: ArrowUpRight,
  bookopen: BookOpen,
  browsercode: BrowserCode,
  closecircle: CloseCircle,
  code: Code,
  cpu: Cpu,
  feather: Feather,
  github: Github,
  image: Image,
  magicwand: MagicWand,
  messagequestion: MessageQuestion,
  paintbrush: Paintbrush,
  palette: Palette,
  pictureframe: PictureFrame,
  shieldcheck: ShieldCheck,
  sparkles: Sparkles,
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
