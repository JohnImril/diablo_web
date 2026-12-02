import { useLayoutEffect, useRef, useState } from "react";
import "./StorageAccessNotice.css";

type Props = {
	title: string;
	message: string;
	onRetry: () => Promise<void>;
};

export default function StorageAccessNotice({ title, message, onRetry }: Props) {
	const [retrying, setRetrying] = useState(false);
	const [retryError, setRetryError] = useState(false);
	const dialogRef = useRef<HTMLDialogElement>(null);
	const buttonRef = useRef<HTMLButtonElement>(null);
	const titleRef = useRef<HTMLHeadingElement>(null);
	const retryInFlight = useRef(false);
	const mounted = useRef(false);
	useLayoutEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		mounted.current = true;
		// Some browsers missing Web Locks also predate native modal dialogs.
		if (typeof dialog.showModal === "function") dialog.showModal();
		else dialog.setAttribute("open", "");
		return () => {
			mounted.current = false;
			dialog.close?.();
		};
	}, []);
	useLayoutEffect(() => {
		(retrying ? titleRef.current : buttonRef.current)?.focus();
	}, [retrying]);
	return (
		<dialog
			ref={dialogRef}
			className="storage-notice"
			role="alertdialog"
			aria-modal="true"
			aria-labelledby="storage-notice-title"
			aria-describedby="storage-notice-description"
			onCancel={(event) => event.preventDefault()}
			onKeyDown={(event) => {
				// There is only one action. Native modality isolates the background;
				// keep Tab on this action rather than moving to browser chrome.
				if (event.key === "Tab") {
					event.preventDefault();
					(retrying ? titleRef.current : buttonRef.current)?.focus();
				}
			}}
		>
			<div className="d1-panel">
				<h1 ref={titleRef} tabIndex={-1} id="storage-notice-title">
					{title}
				</h1>
				<p id="storage-notice-description">{message}</p>
				<p>
					This page has not loaded or changed your saves. Try Again reloads this page to check access again.
				</p>
				<button
					ref={buttonRef}
					type="button"
					className="d1-btn d1-btn--gold"
					disabled={retrying}
					onClick={async () => {
						if (retryInFlight.current) return;
						retryInFlight.current = true;
						setRetrying(true);
						setRetryError(false);
						try {
							await onRetry();
						} catch {
							retryInFlight.current = false;
							if (!mounted.current) return;
							setRetryError(true);
							setRetrying(false);
						}
					}}
				>
					{retrying ? "Reloading…" : "Try Again"}
				</button>
				{retryError && <p role="alert">Could not prepare the reload. Keep this page open and try again.</p>}
			</div>
		</dialog>
	);
}
