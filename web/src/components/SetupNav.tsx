export function SetupNav({ current }: { current?: "project" | "repos" | "room" }) {
  const item = (href: string, key: "project" | "repos" | "room", label: string) => (
    <a
      href={href}
      className={current === key ? "font-semibold text-[var(--navy)]" : "text-[var(--ink-muted)] hover:text-[var(--route-blue)]"}
    >
      {label}
    </a>
  );
  return (
    <nav className="mb-4 flex flex-wrap gap-4 text-sm" aria-label="Setup">
      {item("/", "room", "Control room")}
      {item("/setup/project", "project", "Project")}
      {item("/setup/repos", "repos", "Git repos")}
    </nav>
  );
}
