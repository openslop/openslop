import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

export interface IconProps extends ComponentPropsWithoutRef<"span"> {
	/** Pixel size (number) or any CSS length. Defaults to 16. */
	size?: number | string;
}

export type IconComponent = (props: IconProps) => React.ReactElement;

/**
 * An icon painted from any mask value, so a mark that lives outside the token
 * set — a brand file, say — still takes the current text color.
 */
export function MaskedIcon({
	mask,
	size = 16,
	className,
	style,
	...props
}: IconProps & { mask: string }) {
	return (
		<span
			aria-hidden="true"
			className={cn("icon", className)}
			style={{
				fontSize: typeof size === "number" ? `${size}px` : size,
				...style,
				"--icon-mask": mask,
			}}
			{...props}
		/>
	);
}

function icon(name: string): IconComponent {
	const Component = (props: IconProps) => (
		<MaskedIcon mask={`var(--${name}-icon)`} {...props} />
	);
	Component.displayName = `Icon(${name})`;
	return Component;
}

// To add an icon, define `--<name>-icon` in its `icons/` category file and export `icon("<name>")` here.
export const AlertCircle = icon("alert");
export const AlertCircleFilled = icon("alert-filled");
export const AlertTriangle = icon("alert-triangle");
export const AlignBottom = icon("arrow-line-down");
export const AlignCenter = icon("arrows-inwards");
export const AlignLeft = icon("arrow-line-left");
export const AlignMiddle = icon("arrows-in-line-vertical");
export const AlignRight = icon("arrow-line-right");
export const AlignTop = icon("arrow-line-up");
export const Alternative = icon("alternative");
export const ArrowLeft = icon("arrow-left");
export const ArrowRight = icon("arrow-right");
export const PushIn = icon("push-in");
export const ArrowsStretch = icon("arrows-stretch");
export const Bold = icon("bold");
export const BoltFilled = icon("bolt-filled");
export const BoltOff = icon("bolt-off");
export const BookOpen = icon("book-open");
export const Film = icon("film");
export const FilmSlate = icon("film-slate");
export const FolderOpen = icon("folder-open");
export const FolderOpenFill = icon("folder-open-fill");
export const Forbidden = icon("forbidden");
export const Freeze = icon("freeze");
export const Media = icon("media");
export const Music = icon("music");
export const Proportions = icon("aspect-ratio");
export const ProportionsPortrait = icon("aspect-ratio-portrait");
export const Captions = icon("captions");
export const CaptionsFill = icon("captions-fill");
export const CaptionsAlert = icon("captions-alert");
export const CaptionsReady = icon("captions-ready");
export const MagicCaptions = icon("magic-captions");
export const MagicEdit = icon("magic-edit");
export const Check = icon("check");
export const CheckCircle = icon("check-circle");
export const ChevronDown = icon("chevron-down");
export const ChevronLeft = icon("chevron-left");
export const ChevronRight = icon("chevron-right");
export const ChevronUp = icon("chevron-up");
export const ChevronsDownUp = icon("collapse");
export const ChevronsLeft = icon("chevrons-left");
export const ChevronsRight = icon("chevrons-right");
export const ChevronsUpDown = icon("expand");
export const Circle = icon("circle");
export const CloudUploadFilled = icon("cloud-upload-filled");
export const CollapseTimeline = icon("collapse-timeline");
export const Contrast = icon("contrast");
export const Coin1 = icon("coin-1");
export const Coin2 = icon("coin-2");
export const Coin3 = icon("coin-3");
export const CreditCard = icon("credit-card");
export const Copy = icon("copy");
export const Camera = icon("camera");
export const Clock = icon("clock");
export const Compass = icon("compass");
export const CornerDownLeft = icon("corner-down-left");
export const CornerDownRight = icon("corner-down-right");
export const Crosshair = icon("crosshair");
export const Download = icon("download");
export const ExpandTimeline = icon("expand-timeline");
export const Eye = icon("eye");
export const ExternalLink = icon("external-link");
export const EyeOff = icon("eye-off");
export const Globe = icon("globe");
export const GripVertical = icon("grabber");
export const History = icon("history");
export const Key = icon("key");
export const Home = icon("home");
export const Hourglass = icon("hour-glass");
export const InsertElement = icon("insert-element");
export const InsertElementFill = icon("insert-element-fill");
export const Image = icon("image");
export const Info = icon("info");
export const HelpCircle = icon("help-circle");
export const InfoFill = icon("info-fill");
export const ImagePlus = icon("add-image");
export const Italic = icon("italic");
export const Layout = icon("layout");
export const Lightbulb = icon("lightbulb");
export const LightningFilled = icon("lightning-filled");
export const Link = icon("link");
export const LinkedOff = icon("linked-off");
export const LinkedOn = icon("linked-on");
export const Loader2 = icon("spinner");
export const Lock = icon("lock");
export const LogoDiscord = icon("logo-discord");
export const LogoGithub = icon("logo-github");
export const LogoReddit = icon("logo-reddit");
export const LogoX = icon("logo-x");
export const LogoYoutube = icon("logo-youtube");
export const LogOut = icon("log-out");
export const MagicVideo = icon("magic-video");
export const Mail = icon("mail");
export const Heart = icon("heart");
export const MapPin = icon("map-pin");
export const Maximize = icon("maximize");
export const Maximize2 = icon("maximize-2");
export const Minus = icon("minus");
export const Minutes1 = icon("minutes-1");
export const Minutes2 = icon("minutes-2");
export const Minutes3 = icon("minutes-3");
export const MoreHorizontal = icon("more-horizontal");
export const MoreVertical = icon("more-vertical");
export const Mic = icon("mic");
export const Monitor = icon("monitor");
export const Moon = icon("moon");
export const Motion = icon("motion");
export const MonitorOff = icon("monitor-off");
export const Package = icon("package");
export const Palette = icon("theme-swatches");
export const PaletteOff = icon("theme-swatches-off");
export const PanelLeft = icon("sidebar-left");
export const PanelRight = icon("layout-alt-4");
export const PanelTop = icon("layout-alt-3");
export const LayersPlus = icon("layers-plus");
export const Pause = icon("pause");
export const PlaybackSpeed = icon("playback-speed");
export const Pencil = icon("pencil");
export const Pin = icon("pin-alt-full");
export const Play = icon("play");
export const PlayCircle = icon("play-circle");
export const Plus = icon("plus");
export const PlusCircle = icon("plus-circle");
export const RotateCcw = icon("rotate-ccw");
export const RefreshCw = icon("refresh-cw");
export const Repeat = icon("repeat");
export const Search = icon("search");
export const Settings = icon("settings");
export const Shield = icon("shield");
export const SlidersHorizontal = icon("sliders");
export const SlidersAlt = icon("sliders-alt");
export const Stop = icon("stop");
export const Smile = icon("smile");
export const MagicSmile = icon("magic-smile");
export const Mcp = icon("mcp");
export const Robot = icon("robot");
export const RobotFill = icon("robot-fill");
export const SlidersAltFill = icon("sliders-alt-fill");
export const Sparkles = icon("magic");
export const SparklesFill = icon("magic-fill");
export const SquareFilled = icon("square-filled");
export const StockAlt = icon("stock-alt");
export const StockAltFill = icon("stock-alt-fill");
export const Thickness = icon("thickness");
export const TextSize = icon("text-size");
export const Timeline = icon("timeline");
export const TextBox = icon("text-box");
export const Timer = icon("timer");
export const Tag = icon("tag");
export const Star = icon("star");
export const Sun = icon("sun");
export const Template = icon("template");
export const TextBoxFill = icon("text-box-fill");
export const Transition = icon("transition");
export const Translate = icon("translate");
export const Trim = icon("trim");
export const Trash2 = icon("trash");
export const Underline = icon("underline");
export const Upload = icon("upload");
export const Undo = icon("undo");
export const User = icon("user");
export const UserOverdub = icon("user-overdub");
export const UserPlus = icon("user-plus");
export const Video = icon("video");
export const Voice = icon("voice");
export const Volume2 = icon("volume-2");
export const VolumeX = icon("volume-x");
export const Wand2 = icon("magic-wand");
export const Waveform = icon("wave-sine");
export const X = icon("x");
export const ZoomIn = icon("zoom-in");
export const ZoomOut = icon("zoom-out");
