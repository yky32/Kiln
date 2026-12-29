import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Thinking · Kiln",
};

export default function ThinkingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
