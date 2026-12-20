import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { within, userEvent, expect } from "storybook/test";
import { example } from "./example";
const meta = {
  title: "Review/AI collaboration",
  render: example(),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
function walkthrough(...buttons: string[]): Story["play"] {
  return async ({ canvasElement }) => {
    const page = within(canvasElement);
    for (const name of buttons) {
      const dialog = page.queryByRole("dialog");
      const target = dialog ? within(dialog) : page;
      await userEvent.click(await target.findByRole("button", { name }));
    }
    await expect(page.getByRole("dialog")).toHaveAttribute("open");
  };
}
export const Generate: Story = {
  play: walkthrough("Generate draft", "Generate draft"),
};
export const EvidenceQuestion: Story = {
  play: walkthrough("Ask AI", "Check against transcript"),
};
export const Revision: Story = {
  play: walkthrough("Rewrite", "Suggest revision"),
};
export const Clarification: Story = {
  render: example(0, "prior"),
  play: walkthrough("Clarify with AI"),
};
export const SecondReview: Story = {
  play: walkthrough("Second review", "Start review"),
};
export const Russian: Story = {
  play: walkthrough("RU", "Спросить ИИ", "Что упущено?"),
};
