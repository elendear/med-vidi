import { AudioSessions } from "../features/review/AudioSessions";
import { Language } from "../ui/language";
import "./globals.css";
import { themeInit } from "../ui/theme";
export const metadata = {
  title: "Trace · Visit review",
  description: "Independent concept · Synthetic data · Simulated AI",
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <Language>
          <AudioSessions>{children}</AudioSessions>
        </Language>
      </body>
    </html>
  );
}
