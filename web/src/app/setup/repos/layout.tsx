import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Repositories · Kiln",
};

export default function GitReposLayout({ children }: { children: React.ReactNode }) {
  return children;
}
