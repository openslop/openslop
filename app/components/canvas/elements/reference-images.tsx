import { EmptyState } from "@/components/ui/empty-state";
import { Search } from "@/components/ui/icon";

export const NoReferenceImages = () => (
	<EmptyState
		icon={Search}
		title="No references yet"
		description="References you add show up here"
	/>
);
