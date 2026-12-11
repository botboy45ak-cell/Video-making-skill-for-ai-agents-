// Re-mounted on every page change, so each page fades and rises in smoothly.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
