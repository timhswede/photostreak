import Link from "next/link";

const links = [
  { href: "/", label: "Home" },
  { href: "/login", label: "Login" },
  { href: "/account", label: "Account" },
];

export function Navbar() {
  return (
    <nav className="top-0 z-100 w-full flex items-center justify-center gap-6 p-4 border-b">
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className="text-sm hover:underline"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
