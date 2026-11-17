import Link from "next/link";

const links = [
  { href: "/", label: "Home" },
  { href: "/account", label: "Account" },
];

export function Navbar() {
  return (
    <nav className="sticky bottom-0 z-100 mt-auto flex w-full items-center justify-center gap-6 border-t bg-background/90 p-4 backdrop-blur">
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
