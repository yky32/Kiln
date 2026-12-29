import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Git repos · Kiln",
};

export default function GitReposLayout({ children }: { children: React.ReactNode }) {
  return children;
}
