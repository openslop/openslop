import { Button } from "@/components/ui/button";
import { logo } from "@/lib/logos";
import { LogoImage } from "./logo-image";

interface GoogleOAuthButtonProps {
	onClick: () => void;
	children?: React.ReactNode;
}

export default function GoogleOAuthButton({
	onClick,
	children,
}: GoogleOAuthButtonProps) {
	return (
		<Button
			type="button"
			variant="outline"
			size="cta"
			onClick={onClick}
			className="w-full gap-2.5"
		>
			<LogoImage logo={logo("google")} alt="" size={16} />
			{children ?? "Continue with Google"}
		</Button>
	);
}
