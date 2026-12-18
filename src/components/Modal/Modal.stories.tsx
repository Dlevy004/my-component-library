import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	Canvas,
	Controls,
	Description,
	Heading,
	Source,
	Stories,
	Title,
} from "@storybook/addon-docs/blocks";
import { expect, fn, waitFor, within } from "storybook/test";
import { Modal, type ModalProps } from "./Modal";
import componentSource from "./Modal.tsx?raw";

const description = [
	"A dialog that opens over the page with a slightly blurred backdrop. Use it to confirm an action (such as deleting something), to show a short message, or to hold a small form. A colored header carries the title, and the buttons stay in view while long content scrolls.",
	"",
	"**Requirements**",
	"- React 18+, Tailwind CSS v4 with a class-based dark variant (`@custom-variant dark (&:where(.dark, .dark *));`)",
	"",
	"**Good to know**",
	"- It is controlled: keep `open` in state and set it to false in `onClose`, which fires for the cancel button, the Esc key and clicks on the backdrop.",
	"- It is built on the native `<dialog>` element, so the page behind it is blocked, the focus stays inside and Esc works without extra code. The focus starts on the first focusable element, which is the cancel button in a confirm dialog, so a stray Enter does not delete anything. When it closes, the focus returns to the button that opened it.",
	"- Pass `onConfirm` to get a confirm button. It does not close the modal: close it yourself when your action is done. It may be async. While it runs, both buttons are disabled and Esc and backdrop clicks are ignored. If it throws, the error's message is shown in the modal (`fallbackError` for anything that is not an Error) and the modal stays open.",
	"- `variant=\"danger\"` makes the header and the confirm button red, for destructive actions.",
	"- The content stays mounted while the modal is closed. For a form, render it only when open (`{open && <Form />}`) or change its `key`, otherwise typed text is still there next time.",
	"- `footer` replaces the default buttons, and `footer={null}` leaves them out, for content that has its own buttons. Esc and the backdrop still close it.",
	"- `closeOnBackdropClick={false}` is for questions that must be answered. The Esc key still closes the modal.",
	"- `size` sets the largest width (`sm` 24rem, `md` 32rem, `lg` 44rem). On small screens it keeps a 1rem margin on both sides. Long content scrolls inside the modal.",
	"- It fades in and out in 200 ms, and instantly with reduced motion. Page scroll is locked while it is open and the previous value is restored.",
	"- The header text is white (dark in dark mode), so pick `accentColor` with at least 4.5:1 contrast against white and a light `accentColorDark`.",
	"- The backdrop blur needs `backdrop-filter` support. Without it the backdrop is only dimmed.",
	"- In the examples below, press the button to open the modal. The modal covers this whole page while it is open.",
].join("\n");

const usageImport = `import { Modal } from "./components/Modal/Modal";`;

const usageSnippet = `import { useState } from "react";
import { Modal } from "./components/Modal/Modal";

export function DeleteReferenceButton() {
	const [open, setOpen] = useState(false);

	return (
		<>
			<button type="button" onClick={() => setOpen(true)}>
				Delete
			</button>
			<Modal
				open={open}
				onClose={() => setOpen(false)}
				title="Delete reference"
				description='Are you sure you want to delete "Kitchen renovation"?'
				variant="danger"
				confirmLabel="Delete"
				onConfirm={async () => {
					await deleteReference(); // throw an Error to show a message
					setOpen(false);
				}}
			/>
		</>
	);
}`;

function DocsPage() {
	return (
		<>
			<Title />
			<Description />
			<Canvas
				of={Default}
				source={{ code: componentSource, language: "tsx" }}
			/>
			<Heading>Usage</Heading>
			<Source of={Default} />
			<Controls />
			<Stories includePrimary={false} />
		</>
	);
}

const longText = Array.from({ length: 14 }, (_, index) => (
	<p key={index}>
		Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod
		tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim
		veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip.
	</p>
));

// The modal is controlled, so the demo keeps `open` in state. Confirming
// closes it once the action is done, like a real app would.
function ModalDemo({
	triggerLabel = "Open modal",
	...args
}: ModalProps & { readonly triggerLabel?: string }) {
	const [open, setOpen] = useState(args.open);

	return (
		<>
			<button
				type="button"
				onClick={() => setOpen(true)}
				className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white"
			>
				{triggerLabel}
			</button>
			<Modal
				{...args}
				open={open}
				onClose={() => {
					args.onClose();
					setOpen(false);
				}}
				onConfirm={
					args.onConfirm &&
					(async () => {
						await args.onConfirm!();
						setOpen(false);
					})
				}
			/>
		</>
	);
}

// Closes the modal and opens it again while the fade-out is still running
function ReopenDemo(args: ModalProps) {
	const [open, setOpen] = useState(true);

	useEffect(() => {
		const close = setTimeout(() => setOpen(false), 50);
		const reopen = setTimeout(() => setOpen(true), 120);
		return () => {
			clearTimeout(close);
			clearTimeout(reopen);
		};
	}, []);

	return <Modal {...args} open={open} />;
}

const mockReducedMotion = () => {
	const original = window.matchMedia;
	window.matchMedia = ((query: string) =>
		({
			matches: query.includes("prefers-reduced-motion"),
			media: query,
		}) as MediaQueryList) as typeof window.matchMedia;
	return () => {
		window.matchMedia = original;
	};
};

// Lets a test finish a pending action whenever it wants
let release: () => void = () => {};
const pendingAction = () =>
	new Promise<void>((resolve) => {
		release = resolve;
	});

const meta = {
	title: "Components/Overlays/Modal",
	component: Modal,
	tags: ["autodocs"],
	parameters: {
		layout: "centered",
		docs: {
			page: DocsPage,
			description: { component: description },
			source: {
				// show usage of <Modal>, not of the demo wrapper
				transform: (code: string) =>
					code.trimStart().startsWith("<")
						? `${usageImport}\n\n${code
								.replaceAll("<ModalDemo", "<Modal")
								.replaceAll("</ModalDemo>", "</Modal>")
								.replace(/\n\s*(key|triggerLabel)="[^"]*"/g, "")}`
						: code,
			},
		},
	},
	decorators: [
		(Story) => (
			<div className="text-neutral-900 dark:text-neutral-100">
				<Story />
			</div>
		),
	],
	args: {
		open: false,
		onClose: fn(),
		onConfirm: fn(),
		title: "Delete reference",
		description:
			'Are you sure you want to delete the reference "Kitchen renovation"?',
		variant: "danger",
		confirmLabel: "Delete",
	},
	argTypes: {
		onClose: { control: false },
		onConfirm: { control: false },
		children: { control: false },
		footer: { control: false },
		accentColor: { control: "color" },
		accentColorDark: { control: "color" },
	},
	render: (args) => <ModalDemo key={String(args.open)} {...args} />,
	beforeEach: () => {
		document.body.style.overflow = "";
	},
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

type PlayContext = Parameters<NonNullable<Story["play"]>>[0];

const openModal = async (
	{ canvas, userEvent }: Pick<PlayContext, "canvas" | "userEvent">,
	name = "Delete reference",
) => {
	await userEvent.click(await canvas.findByRole("button", { name: "Open modal" }));
	const dialog = await canvas.findByRole("dialog", { name });
	await waitFor(() => expect(dialog).toHaveAttribute("data-shown"));
	return dialog;
};

const expectClosed = (dialog: HTMLElement) =>
	waitFor(() => expect(dialog).not.toHaveAttribute("open"), { timeout: 2000 });

export const Default: Story = {
	parameters: {
		docs: { source: { type: "code", language: "tsx", code: usageSnippet } },
	},
};

export const Localized: Story = {
	args: {
		title: "Referencia törlése",
		description:
			'Biztos vagy benne, hogy törlöd a(z) "Konyhafelújítás" referenciát?',
		confirmLabel: "Törlés",
		cancelLabel: "Mégse",
		confirmingLabel: "Törlés...",
		fallbackError: "Sikertelen törlés",
	},
	render: (args) => (
		<ModalDemo
			key={String(args.open)}
			triggerLabel="Törlés megnyitása"
			{...args}
		/>
	),
};

export const Information: Story = {
	args: {
		title: "Opening hours",
		description: undefined,
		variant: "default",
		onConfirm: undefined,
		cancelLabel: "Close",
		children: (
			<ul className="list-disc pl-5">
				<li>Monday to Friday: 8:00 to 16:00</li>
				<li>Saturday: 9:00 to 12:00</li>
			</ul>
		),
	},
};

export const WithContent: Story = {
	args: {
		title: "Rename reference",
		description: "Enter a new title for this reference.",
		variant: "default",
		confirmLabel: "Save",
		children: (
			<label className="flex flex-col gap-1.5">
				Title
				<input
					defaultValue="Kitchen renovation"
					className="rounded-lg border-2 border-neutral-400 bg-transparent p-2 dark:border-neutral-600"
				/>
			</label>
		),
	},
};

export const Small: Story = {
	args: { size: "sm" },
};

export const LongContent: Story = {
	args: {
		size: "lg",
		title: "Terms of service",
		variant: "default",
		confirmLabel: "Accept",
		description: "Please read the terms before you continue.",
		children: longText,
	},
};

export const CustomFooter: Story = {
	args: {
		title: "Heads up",
		description: "Your changes are saved automatically.",
		variant: "default",
		onConfirm: undefined,
		cancelLabel: "Close",
		footer: (
			<p className="text-center text-sm">
				Need help? <a href="#support" className="underline">Contact support</a>
			</p>
		),
	},
};

export const OpensAndClosesWithCancel: Story = {
	tags: ["!dev", "!autodocs"],
	play: async ({ canvas, userEvent, args }) => {
		await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();

		const dialog = await openModal({ canvas, userEvent });
		await expect(dialog).toHaveAttribute("open");
		await expect(document.body.style.overflow).toBe("hidden");
		await expect(dialog).toHaveAccessibleDescription(
			'Are you sure you want to delete the reference "Kitchen renovation"?',
		);
		await expect(
			within(dialog).getByRole("heading", { level: 2, name: "Delete reference" }),
		).toBeInTheDocument();
		await expect(Math.round(parseFloat(getComputedStyle(dialog).maxWidth))).toBe(512);

		await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
		await expect(args.onClose).toHaveBeenCalledOnce();
		await expectClosed(dialog);
		await expect(document.body.style.overflow).toBe("");
	},
};

export const ConfirmCallsHandlerAndCloses: Story = {
	tags: ["!dev", "!autodocs"],
	play: async ({ canvas, userEvent, args }) => {
		const dialog = await openModal({ canvas, userEvent });
		await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

		await waitFor(() => expect(args.onConfirm).toHaveBeenCalledOnce());
		await expectClosed(dialog);
		// closing after the action is the parent's job, and it did not go through onClose
		await expect(args.onClose).not.toHaveBeenCalled();
	},
};

export const InformationHasOnlyCloseButton: Story = {
	...Information,
	tags: ["!dev", "!autodocs"],
	play: async ({ canvas, userEvent }) => {
		const dialog = await openModal({ canvas, userEvent }, "Opening hours");
		const buttons = within(dialog).getAllByRole("button");
		await expect(buttons).toHaveLength(1);
		await expect(buttons[0]).toHaveTextContent("Close");
		// no description: nothing describes the dialog
		await expect(dialog).not.toHaveAttribute("aria-describedby");
	},
};

export const ShowsPendingState: Story = {
	tags: ["!dev", "!autodocs"],
	args: { onConfirm: fn(pendingAction) },
	play: async ({ canvas, userEvent, args }) => {
		const dialog = await openModal({ canvas, userEvent });
		await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

		const working = await within(dialog).findByRole("button", {
			name: "Working...",
		});
		await expect(working).toBeDisabled();
		await expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
		await expect(dialog).toHaveAttribute("aria-busy", "true");

		// Esc and a click on the backdrop are ignored while the action runs
		const cancel = new Event("cancel", { cancelable: true });
		dialog.dispatchEvent(cancel);
		await expect(cancel.defaultPrevented).toBe(true);
		dialog.click();
		await expect(args.onClose).not.toHaveBeenCalled();
		await expect(dialog).toHaveAttribute("open");

		release();
		await expectClosed(dialog);
	},
};

export const ShowsThrownErrorAndClearsItOnClose: Story = {
	tags: ["!dev", "!autodocs"],
	args: {
		onConfirm: fn(async () => {
			throw new Error("The reference is still in use");
		}),
	},
	play: async ({ canvas, userEvent, args }) => {
		const dialog = await openModal({ canvas, userEvent });
		await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

		await expect(await within(dialog).findByRole("alert")).toHaveTextContent(
			"The reference is still in use",
		);
		// still open and usable again
		await expect(dialog).toHaveAttribute("open");
		await expect(within(dialog).getByRole("button", { name: "Delete" })).toBeEnabled();
		await expect(dialog).toHaveAttribute("aria-busy", "false");

		// closing clears the message
		await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
		await expect(args.onClose).toHaveBeenCalledOnce();
		await expectClosed(dialog);

		const reopened = await openModal({ canvas, userEvent });
		await expect(within(reopened).queryByRole("alert")).not.toBeInTheDocument();
	},
};

export const UsesFallbackError: Story = {
	tags: ["!dev", "!autodocs"],
	args: {
		onConfirm: fn(async () => {
			// something that is not an Error object
			throw "nope";
		}),
	},
	play: async ({ canvas, userEvent }) => {
		const dialog = await openModal({ canvas, userEvent });
		await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

		await expect(await within(dialog).findByRole("alert")).toHaveTextContent(
			"Something went wrong",
		);
	},
};

export const ClosesOnEscape: Story = {
	tags: ["!dev", "!autodocs"],
	play: async ({ canvas, userEvent, args }) => {
		const dialog = await openModal({ canvas, userEvent });

		// Synthetic key presses cannot trigger the browser's own Esc handling,
		// so dispatch the event the browser would send
		const cancel = new Event("cancel", { cancelable: true });
		dialog.dispatchEvent(cancel);
		await expect(cancel.defaultPrevented).toBe(true);
		await expect(args.onClose).toHaveBeenCalledOnce();
		await expectClosed(dialog);
	},
};

export const ClosesOnBackdropClick: Story = {
	tags: ["!dev", "!autodocs"],
	play: async ({ canvas, userEvent, args }) => {
		const dialog = await openModal({ canvas, userEvent });

		// a click inside the modal must not close it
		await userEvent.click(within(dialog).getByText("Delete reference"));
		await expect(args.onClose).not.toHaveBeenCalled();

		// a click on the dialog element itself is a click on the backdrop
		dialog.click();
		await expect(args.onClose).toHaveBeenCalledOnce();
		await expectClosed(dialog);
	},
};

export const BackdropClickCanBeDisabled: Story = {
	tags: ["!dev", "!autodocs"],
	args: { closeOnBackdropClick: false },
	play: async ({ canvas, userEvent, args }) => {
		const dialog = await openModal({ canvas, userEvent });

		dialog.click();
		await expect(args.onClose).not.toHaveBeenCalled();
		await expect(dialog).toHaveAttribute("open");

		// Esc still closes it
		dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
		await expect(args.onClose).toHaveBeenCalledOnce();
		await expectClosed(dialog);
	},
};

export const ReopensDuringFadeOut: Story = {
	tags: ["!dev", "!autodocs"],
	render: (args) => <ReopenDemo {...args} />,
	play: async ({ canvas }) => {
		const dialog = await canvas.findByRole("dialog", { name: "Delete reference" });
		// wait past the moment the first close would have finished (50 + 200 ms)
		await new Promise((resolve) => setTimeout(resolve, 500));
		await expect(dialog).toHaveAttribute("open");
		await expect(dialog).toHaveAttribute("data-shown");
	},
};

export const ClosesInstantlyWithReducedMotion: Story = {
	tags: ["!dev", "!autodocs"],
	beforeEach: mockReducedMotion,
	play: async ({ canvas, userEvent }) => {
		const dialog = await openModal({ canvas, userEvent });
		await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(dialog).not.toHaveAttribute("open"), {
			timeout: 100,
		});
	},
};

export const RestoresPageScroll: Story = {
	tags: ["!dev", "!autodocs"],
	beforeEach: () => {
		document.body.style.overflow = "scroll";
		return () => {
			document.body.style.overflow = "";
		};
	},
	play: async ({ canvas, userEvent }) => {
		const dialog = await openModal({ canvas, userEvent });
		await expect(document.body.style.overflow).toBe("hidden");

		await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
		await expectClosed(dialog);
		await expect(document.body.style.overflow).toBe("scroll");
	},
};

export const ManagesFocus: Story = {
	tags: ["!dev", "!autodocs"],
	play: async ({ canvas, userEvent }) => {
		const trigger = await canvas.findByRole("button", { name: "Open modal" });
		await userEvent.click(trigger);
		const dialog = await canvas.findByRole("dialog", { name: "Delete reference" });

		// the safe choice gets the focus, not the destructive one
		const cancel = within(dialog).getByRole("button", { name: "Cancel" });
		await waitFor(() => expect(cancel).toHaveFocus());

		await userEvent.click(cancel);
		await waitFor(() => expect(trigger).toHaveFocus(), { timeout: 2000 });
	},
};

export const FooterCanBeReplaced: Story = {
	...CustomFooter,
	tags: ["!dev", "!autodocs"],
	play: async ({ canvas, userEvent }) => {
		const dialog = await openModal({ canvas, userEvent }, "Heads up");
		await expect(within(dialog).getByRole("link", { name: "Contact support" })).toBeInTheDocument();
		await expect(within(dialog).queryAllByRole("button")).toHaveLength(0);
	},
};

export const FooterCanBeLeftOut: Story = {
	tags: ["!dev", "!autodocs"],
	args: { footer: null },
	play: async ({ canvas, userEvent, args }) => {
		const dialog = await openModal({ canvas, userEvent });
		await expect(within(dialog).queryAllByRole("button")).toHaveLength(0);

		// Esc still closes it
		dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
		await expect(args.onClose).toHaveBeenCalledOnce();
		await expectClosed(dialog);
	},
};

export const SmallSizeLimit: Story = {
	tags: ["!dev", "!autodocs"],
	args: { size: "sm" },
	play: async ({ canvas, userEvent }) => {
		const dialog = await openModal({ canvas, userEvent });
		await expect(Math.round(parseFloat(getComputedStyle(dialog).maxWidth))).toBe(384);
	},
};

export const LargeSizeLimit: Story = {
	tags: ["!dev", "!autodocs"],
	args: { size: "lg" },
	play: async ({ canvas, userEvent }) => {
		const dialog = await openModal({ canvas, userEvent });
		await expect(Math.round(parseFloat(getComputedStyle(dialog).maxWidth))).toBe(704);
	},
};

export const KeepsMarginOnNarrowScreens: Story = {
	tags: ["!dev", "!autodocs"],
	args: { size: "lg" },
	decorators: [
		(Story) => (
			<div style={{ width: 300 }}>
				<Story />
			</div>
		),
	],
	play: async ({ canvas, userEvent }) => {
		const dialog = await openModal({ canvas, userEvent });
		// the margin is relative to the viewport, not to the narrow container
		const width = dialog.getBoundingClientRect().width;
		await expect(width).toBeLessThanOrEqual(window.innerWidth - 32 + 1);
	},
};

export const LongContentScrollsInside: Story = {
	...LongContent,
	tags: ["!dev", "!autodocs"],
	play: async ({ canvas, userEvent }) => {
		const dialog = await openModal({ canvas, userEvent }, "Terms of service");
		const body = dialog.querySelector<HTMLElement>("[data-modal-body]")!;

		// the body scrolls, the modal itself stays within the screen
		await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
		await expect(dialog.getBoundingClientRect().height).toBeLessThanOrEqual(
			window.innerHeight * 0.9 + 1,
		);
		// and the buttons are still in view
		const accept = within(dialog).getByRole("button", { name: "Accept" });
		await expect(accept.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			window.innerHeight,
		);
	},
};