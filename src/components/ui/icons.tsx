import { cn } from "cn";
import type { ComponentType } from "react";
import type { IconProps } from "reicon-react";
import Add from "reicon-react/icons/Add";
import AddCircle from "reicon-react/icons/AddCircle";
import AlertTriangle from "reicon-react/icons/AlertTriangle";
import Check from "reicon-react/icons/Check";
import ChevronDown from "reicon-react/icons/ChevronDown";
import ChevronLeft from "reicon-react/icons/ChevronLeft";
import ChevronRight from "reicon-react/icons/ChevronRight";
import CircleInfo from "reicon-react/icons/CircleInfo";
import CloseCircle from "reicon-react/icons/CloseCircle";
import Copy from "reicon-react/icons/Copy";
import Download from "reicon-react/icons/Download";
import ImagePlus from "reicon-react/icons/ImagePlus";
import Loader from "reicon-react/icons/Loader";
import Minus from "reicon-react/icons/Minus";
import Moon from "reicon-react/icons/Moon";
import Refresh from "reicon-react/icons/Refresh";
import Sun from "reicon-react/icons/Sun";
import TransferH from "reicon-react/icons/TransferH";
import Undo from "reicon-react/icons/Undo";
import Upload from "reicon-react/icons/Upload";
import Close from "reicon-react/icons/X";

type ReiconComponent = ComponentType<IconProps>;
type WrappedIconProps = Omit<IconProps, "weight">;

function createReicon(Component: ReiconComponent, name: string, baseClass = "") {
  function Reicon(props: WrappedIconProps) {
    return (
      <Component
        weight="Outline"
        aria-hidden="true"
        focusable="false"
        {...props}
        className={cn("shrink-0", baseClass, props.className)}
      />
    );
  }

  Reicon.displayName = name;
  return Reicon;
}

export const UndoIcon = createReicon(Undo, "UndoIcon");
export const UploadIcon = createReicon(Upload, "UploadIcon");
export const DownloadIcon = createReicon(Download, "DownloadIcon");
export const CopyIcon = createReicon(Copy, "CopyIcon");
export const CheckIcon = createReicon(Check, "CheckIcon");
export const RotateCcwIcon = createReicon(Refresh, "RotateCcwIcon");
export const LoaderCircleIcon = createReicon(Loader, "LoaderCircleIcon");
export const LoaderSpinnerIcon = createReicon(Loader, "LoaderSpinnerIcon", "animate-spin");
export const ImagePlusIcon = createReicon(ImagePlus, "ImagePlusIcon");
export const SunIcon = createReicon(Sun, "SunIcon");
export const MoonIcon = createReicon(Moon, "MoonIcon");
export const ThemeSunIcon = createReicon(Sun, "ThemeSunIcon", "theme-icon theme-icon-sun");
export const ThemeMoonIcon = createReicon(Moon, "ThemeMoonIcon", "theme-icon theme-icon-moon");
export const ChevronDownIcon = createReicon(
  ChevronDown,
  "ChevronDownIcon",
  "pointer-events-none text-muted-foreground",
);
export const ChevronsLeftRightIcon = createReicon(TransferH, "ChevronsLeftRightIcon");
export const MinusIcon = createReicon(Minus, "MinusIcon");
export const PlusIcon = createReicon(Add, "PlusIcon");
export const ChevronLeftIcon = createReicon(ChevronLeft, "ChevronLeftIcon");
export const ChevronRightIcon = createReicon(ChevronRight, "ChevronRightIcon");
export const InfoIcon = createReicon(CircleInfo, "InfoIcon");
export const AlertTriangleIcon = createReicon(AlertTriangle, "AlertTriangleIcon");
export const CloseCircleIcon = createReicon(CloseCircle, "CloseCircleIcon");
export const CloseIcon = createReicon(Close, "CloseIcon");
export const AddIcon = createReicon(Add, "AddIcon");
export const AddCircleIcon = createReicon(AddCircle, "AddCircleIcon");
