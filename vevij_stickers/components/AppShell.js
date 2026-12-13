import Link from "next/link";
import { useRouter } from "next/router";
import { History as HistoryIcon, Layers, LogOut, Settings2, Sticker } from "lucide-react";

const NAV = [
  { href: "/stickers", label: "Generator", icon: Layers },
  { href: "/history", label: "History", icon: HistoryIcon },
  { href: "/settings", label: "Templates", icon: Settings2 },
];

export default function AppShell({ user, onLogout, children }) {
  const router = useRouter();
  const initial = (user?.email || "?").trim().charAt(0).toUpperCase();
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-badge"><Sticker size={21} /></span>
          <span>
            <strong>Vevij Stickers</strong>
            <small>Excel → Stickers</small>
          </span>
        </div>
        <nav className="sidebar-nav" aria-label="Main">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={`side-link${router.pathname === href ? " active" : ""}`}>
              <Icon size={18} /> {label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="user-chip">
            <span className="avatar" aria-hidden="true">{initial}</span>
            <span className="email" title={user?.email}>{user?.email}</span>
          </div>
          <button type="button" className="btn-secondary btn-small" onClick={onLogout} style={{ justifyContent: "center" }}>
            <LogOut size={15} /> Logout
          </button>
        </div>
      </aside>
      <main className="shell-main">{children}</main>
    </div>
  );
}
