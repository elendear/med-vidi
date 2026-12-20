import type { StorybookConfig } from "@storybook/nextjs-vite";
const config: StorybookConfig = {
  storySorts: [
    {
      order: [
        "Foundations",
        [
          "Overview",
          "Color",
          "Typography",
          "Spacing and shape",
          "Iconography",
          "Motion",
          "Interaction states",
        ],
        "Components",
        [
          "Assistant",
          "AITools",
          "ReviewHelp",
          "LanguageSwitch",
          "ThemeSwitch",
          "ReviewItem",
          "SourceLink",
          "EvidencePanel",
          "Recording",
          "SelectField",
          "DecisionBar",
          "ReviewProgress",
          "Preview",
          "ReadNote",
          "ChangeHistory",
          "VisitQueue",
          "ConfirmDecision",
          "Sheet",
          "Brand",
        ],
        "Review",
      ],
    },
  ],
  staticDirs: [{ from: "../public/clips", to: "/clips" }],
  stories: ["../features/**/*.mdx", "../features/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs"],
  framework: "@storybook/nextjs-vite",
  features: {
    sidebarOnboardingChecklist: false,
    menuOnboardingChecklist: false,
  },
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  typescript: { reactDocgen: false },
};
export default config;
