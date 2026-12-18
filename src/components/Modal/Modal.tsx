"use client";

import {
	useCallback,
	useEffect,
	useId,
	useRef,
	useState,
	type CSSProperties,
	type ReactNode,
} from "react";

const FADE_MS = 200;

const SIZES = { sm: "24rem", md: "32rem", lg: "44rem" } as const;

export interface ModalProps {
	/** Whether the modal is open */
	readonly open: boolean;
	/** Called when the user asks to close it (cancel button, Esc key, click on the backdrop). Set `open` to false in response */
	readonly onClose: () => void;
	/** Title shown in the colored header. It is the heading of the modal and names it for screen readers */
	readonly title: string;
	/** Text below the header. It is also the accessible description of the modal */
	readonly description?: string;
	/** Content below the description, e.g. form fields. It stays mounted while the modal is closed */
	readonly children?: ReactNode;
	/** Adds a confirm button that calls it. May be async: the buttons are disabled while it runs, and if it throws, the message is shown in the modal. It does not close the modal, do that yourself when it is done */
	readonly onConfirm?: () => void | Promise<void>;
	/** Label of the confirm button */
	readonly confirmLabel?: string;
	/** Label of the confirm button while `onConfirm` is running */
	readonly confirmingLabel?: string;
	/** Label of the cancel button */
	readonly cancelLabel?: string;
	/** "danger" makes the header and the confirm button red, for destructive actions such as deleting */
	readonly variant?: "default" | "danger";
	/** Largest width of the modal. On small screens it always keeps a margin of 1rem */
	readonly size?: "sm" | "md" | "lg";
	/** Replaces the default buttons. Pass `null` to leave the buttons out, e.g. when your content has its own */
	readonly footer?: ReactNode;
	/** Close the modal when the backdrop is clicked. Turn it off for questions that must be answered (the Esc key still closes it) */
	readonly closeOnBackdropClick?: boolean;
	/** Message shown when `onConfirm` throws something that is not an Error */
	readonly fallbackError?: string;
	/** Accent color of the "default" variant (header and confirm button). The text on it is white, so pick a color with at least 4.5:1 contrast against white */
	readonly accentColor?: string;
	/** Accent color in dark mode. The text on it is dark, so pick a light color */
	readonly accentColorDark?: string;
	/** Extra classes for the modal panel */
	readonly className?: string;
}

export function Modal({
	open,
	onClose,
	title,
	description,
	children,
	onConfirm,
	confirmLabel = "Confirm",
	confirmingLabel = "Working...",
	cancelLabel = "Cancel",
	variant = "default",
	size = "md",
	footer,
	closeOnBackdropClick = true,
	fallbackError = "Something went wrong",
	accentColor = "#2563eb",
	accentColorDark = "#60a5fa",
	className = "",
}: ModalProps) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	// a ref, because closing has to be blocked right away while the action runs
	const inFlight = useRef(false);
	const ids = useId();
	const titleId = `${ids}-title`;
	const descriptionId = `${ids}-description`;
	const [pending, setPending] = useState(false);
	const [error, setError] = useState("");

	const requestClose = useCallback(() => {
		if (inFlight.current) return;
		setError("");
		onClose();
	}, [onClose]);

	// Esc and backdrop clicks ask the parent to close, so the fade-out can run
	useEffect(() => {
		const dialog = dialogRef.current!; // always set once effects run

		const handleCancel = (event: Event) => {
			event.preventDefault(); // keep it open until the parent sets open=false
			requestClose();
		};
		// A click on the backdrop lands on the dialog element itself
		const handleClick = (event: MouseEvent) => {
			if (closeOnBackdropClick && event.target === dialog) requestClose();
		};

		dialog.addEventListener("cancel", handleCancel);
		dialog.addEventListener("click", handleClick);
		return () => {
			dialog.removeEventListener("cancel", handleCancel);
			dialog.removeEventListener("click", handleClick);
		};
	}, [requestClose, closeOnBackdropClick]);

	// Open and close the native dialog, with a fade
	useEffect(() => {
		const dialog = dialogRef.current!;

		if (open) {
			if (!dialog.open) dialog.showModal();
			dialog.getBoundingClientRect(); // force a style recalculation so the fade-in runs
			dialog.dataset.shown = "";
			return;
		}

		if (!dialog.open) return;
		delete dialog.dataset.shown;
		const reduceMotion = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		const timer = setTimeout(() => dialog.close(), reduceMotion ? 0 : FADE_MS);
		return () => clearTimeout(timer);
	}, [open]);

	// Lock page scroll while open, then restore the previous value
	useEffect(() => {
		if (!open) return;
		const previous = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = previous;
		};
	}, [open]);

	const handleConfirm = async () => {
		inFlight.current = true;
		setError("");
		setPending(true);

		try {
			await onConfirm!(); // the button only exists when onConfirm is set
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : fallbackError);
		} finally {
			inFlight.current = false;
			setPending(false);
		}
	};

	const tone =
		variant === "danger"
			? "bg-red-700 text-white dark:bg-red-400 dark:text-neutral-900"
			: "bg-(--modal-accent) text-white dark:bg-(--modal-accent-dark) dark:text-neutral-900";
	const focus =
		variant === "danger"
			? "focus-visible:outline-red-700 dark:focus-visible:outline-red-400"
			: "focus-visible:outline-(--modal-accent) dark:focus-visible:outline-(--modal-accent-dark)";
	const button =
		"min-w-28 max-w-40 flex-1 cursor-pointer rounded-md border-2 p-2 font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none";

	const actions =
		footer === undefined ? (
			<div className="flex justify-center gap-4">
				<button
					type="button"
					disabled={pending}
					onClick={requestClose}
					className={`${button} border-neutral-400 hover:bg-neutral-200 focus-visible:outline-neutral-900 dark:border-neutral-600 dark:hover:bg-neutral-800 dark:focus-visible:outline-neutral-100`}
				>
					{cancelLabel}
				</button>
				{onConfirm && (
					<button
						type="button"
						disabled={pending}
						onClick={handleConfirm}
						className={`${button} border-transparent hover:brightness-110 ${tone} ${focus}`}
					>
						{pending ? confirmingLabel : confirmLabel}
					</button>
				)}
			</div>
		) : (
			footer
		);

	return (
		<dialog
			ref={dialogRef}
			aria-labelledby={titleId}
			aria-describedby={description ? descriptionId : undefined}
			aria-busy={pending}
			style={
				{
					"--modal-accent": accentColor,
					"--modal-accent-dark": accentColorDark,
					"--modal-max": SIZES[size],
				} as CSSProperties
			}
			className={`m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-(--modal-max) scale-95 overflow-hidden rounded-2xl border-none bg-white p-0 text-neutral-900 opacity-0 shadow-2xl transition-[opacity,scale] duration-200 ease-out backdrop:bg-black/40 backdrop:opacity-0 backdrop:backdrop-blur-sm backdrop:transition-opacity backdrop:duration-200 data-shown:scale-100 data-shown:opacity-100 [&[data-shown]::backdrop]:opacity-100 motion-reduce:transition-none motion-reduce:backdrop:transition-none dark:bg-neutral-900 dark:text-neutral-100 ${className}`}
		>
			<div className="flex max-h-[inherit] flex-col">
				<header className={`px-6 py-5 ${tone}`}>
					<h2 id={titleId} className="text-xl font-bold">
						{title}
					</h2>
				</header>

				<div
					data-modal-body=""
					className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-5 empty:hidden"
				>
					{description && <p id={descriptionId}>{description}</p>}
					{children}
					{error && (
						<p
							role="alert"
							className="text-sm font-bold text-red-700 dark:text-red-400"
						>
							{error}
						</p>
					)}
				</div>

				{actions !== null && <div className="px-6 pt-1 pb-5">{actions}</div>}
			</div>
		</dialog>
	);
}