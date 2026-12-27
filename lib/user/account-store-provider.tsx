"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createRequiredContext } from "@/lib/components/create-required-context";
import {
	createAccountStore,
	type AccountData,
	type AccountStore,
} from "./account-store";

const [AccountStoreContext, useAccountStoreHandle] =
	createRequiredContext<AccountStore>("AccountStoreProvider");
export { useAccountStoreHandle };

export function AccountStoreProvider({
	account,
	children,
}: {
	account: AccountData;
	children: ReactNode;
}) {
	const [store] = useState(() => createAccountStore(account));
	// Back reopens the page Next cached, then a refresh brings the account as it is now.
	useEffect(() => store.setState(account), [store, account]);
	return <AccountStoreContext value={store}>{children}</AccountStoreContext>;
}
