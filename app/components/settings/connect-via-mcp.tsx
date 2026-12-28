"use client";

import { Fragment } from "react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { ExternalLink, LayersPlus, Mcp } from "@/components/ui/icon";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	connectOptions,
	type ConnectOption,
} from "@/lib/agent/mcp/connect-options";
import { logo } from "@/lib/logos";
import { LogoImage } from "../logo-image";

function OptionMark({ id, brand }: ConnectOption) {
	if (brand) return <LogoImage logo={logo(brand)} alt="" size={16} />;
	return id === "all" ? <LayersPlus /> : <Mcp />;
}

/** Backticked spans of a next step read as code. */
function NextStep({ text }: { text: string }) {
	return (
		<p className="text-label text-muted-foreground">
			{text.split("`").map((part, index) => (
				<Fragment key={index}>
					{index % 2 ? (
						<code className="rounded-sm bg-surface-recessed px-1 font-mono text-foreground">
							{part}
						</code>
					) : (
						part
					)}
				</Fragment>
			))}
		</p>
	);
}

/** A link into another app opens it; a web page opens in a new tab. */
const opensTab = (href: string) => href.startsWith("https:");

function OptionCard(option: ConnectOption) {
	const { name, label, copy, link, next } = option;
	return (
		<div className="flex flex-col gap-2">
			<div className="overflow-hidden rounded-xl border border-border">
				<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-1.5">
					<span className="text-label font-medium text-muted-foreground">
						{label}
					</span>
					<div className="flex items-center gap-1">
						{link && (
							<Button asChild size="sm" variant="ghost">
								<a
									href={link.href}
									{...(opensTab(link.href) && {
										target: "_blank",
										rel: "noreferrer",
									})}
								>
									{link.label}
									<ExternalLink />
								</a>
							</Button>
						)}
						<CopyButton text={copy} label={`Copy the ${name} ${label}`} />
					</div>
				</div>
				<pre className="overflow-x-auto px-3 py-2 font-mono text-label whitespace-pre-wrap break-all text-foreground">
					{copy}
				</pre>
			</div>
			<NextStep text={next} />
		</div>
	);
}

/** One tab per agent, each with what to copy into it and what to do next. */
export function ConnectViaMcp({ url }: { url: string }) {
	const options = connectOptions(url);
	return (
		<Tabs defaultValue={options[0]?.id} className="min-w-0 gap-3">
			<TabsList
				aria-label="Agent"
				className="w-full max-w-full justify-start overflow-x-auto"
			>
				{options.map((option) => (
					<TabsTrigger key={option.id} value={option.id}>
						<OptionMark {...option} />
						{option.name}
					</TabsTrigger>
				))}
			</TabsList>
			{options.map((option) => (
				<TabsContent key={option.id} value={option.id}>
					<OptionCard {...option} />
				</TabsContent>
			))}
		</Tabs>
	);
}
