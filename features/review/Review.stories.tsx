import { Directory } from "../system/Components";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within, userEvent } from "storybook/test";
import { example } from "./example";
const meta = {
  title: "Review/ReviewItem",
  render: example(),
  tags: ["autodocs"],
  parameters: { docs: { page: Directory } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Transcript: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const click = (name: string) =>
      userEvent.click(canvas.getByRole("button", { name }));
    await click("Open source 04:32");
    await click("Edit");
    const field = canvas.getByRole("textbox");
    await userEvent.clear(field);
    await userEvent.type(
      field,
      "Sleep onset is easier. Waking twice most nights.",
    );
    await click("Save changes");
    await click("Undo");
    await expect(
      canvas.getByText("Patient sleeps through the night."),
    ).toBeVisible();
  },
};
export const CorrectStatement: Story = { render: example(0) };
export const UnflaggedError: Story = { render: example(2) };
export const NoSource: Story = { render: example(3) };
export const PriorNoteConflict: Story = { render: example(1, "prior") };
export const LongQuote: Story = { render: example(1, "long") };
export const SharedSource: Story = { render: example(1, "overlap") };
export const InlineError: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText("Edit"));
    await userEvent.clear(canvas.getByRole("textbox"));
    await userEvent.click(canvas.getByText("Save changes"));
    await expect(canvas.getByRole("alert")).toBeVisible();
  },
};
export const ExcludedWithRestore: Story = { render: example(1, "excluded") };
export const StorageUnavailable: Story = { render: example(1, "unavailable") };
export const ReducedMotion: Story = { render: example(1, "reduced") };
export const ChangeHistory: Story = {
  render: example(1, "history"),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText("History"));
  },
};
export const ConfirmDecision: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByText("Open source"));
    await userEvent.click(c.getByText("Accept"));
  },
};

export const ThemeDuringEdit: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("button", { name: /Switch to .* theme/ });
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, " Draft");
    const theme = document.documentElement.dataset.theme;
    await userEvent.click(toggle);
    await expect(document.documentElement.dataset.theme).not.toEqual(theme);
    await expect(input).toHaveValue("Patient sleeps through the night. Draft");
    await userEvent.click(toggle);
  },
};

export const ContextualHelp: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Help and shortcuts" }),
    );
    await expect(canvas.getByRole("dialog")).toHaveTextContent("Check wording");
  },
};
