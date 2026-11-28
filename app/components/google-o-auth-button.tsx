import GoogleIcon from "./google-icon";
import { Button } from "@/components/ui/button";

interface GoogleOAuthButtonProps {
	onClick: () => void;
}

export default function GoogleOAuthButton({ onClick }: GoogleOAuthButtonProps) {
	return (
		<Button
			type="button"
			variant="outline"
			size="cta"
			onClick={onClick}
			className="w-full gap-2.5"
		>
			<GoogleIcon />
			Continue with Google
		</Button>
	);
}
