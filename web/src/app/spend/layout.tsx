import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Spend · Kiln",
};

export default function SpendLayout({ children }: { children: React.ReactNode }) {
  return children;
}
