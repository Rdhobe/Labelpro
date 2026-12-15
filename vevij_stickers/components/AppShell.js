import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { History as HistoryIcon, Layers, LogOut, Settings2, Users as UsersIcon, ShieldOff } from "lucide-react";
import { ensureUserProfile, isAdminProfile, subscribeUserProfile } from "../lib/profile";

const NAV = [
  { href: "/stickers", label: "Generator", icon: Layers },
  { href: "/history", label: "History", icon: HistoryIcon },
  { href: "/settings", label: "Templates", icon: Settings2 },
];

export default function AppShell({ user, onLogout, children, compactRail = true }) {
  const router = useRouter();
  const [profileState, setProfileState] = useState(null);

  useEffect(() => {
    if (!user?.uid) return;
    let unsub = () => {};
    let cancelled = false;
    (async () => {
      try { await ensureUserProfile(user); } catch { /* Firestore/rules not ready — app still usable */ }
      if (cancelled) return;
      unsub = subscribeUserProfile(user.uid, setProfileState);
    })();
    return () => { cancelled = true; unsub(); };
  }, [user]);

  const profile = user?.uid ? profileState : null;
  const label = profile?.name || user?.displayName || user?.email || "";
  const initial = (label || "?").trim().charAt(0).toUpperCase();
  const admin = isAdminProfile(profile);
  const nav = admin ? [...NAV, { href: "/admin", label: "Admin", icon: UsersIcon }] : NAV;

  if (profile?.active === false) {
    return (
      <div className="container">
        <div className="card animate-in" style={{ maxWidth: 560, margin: "12vh auto", padding: "2.6rem 2rem", textAlign: "center" }}>
          <ShieldOff size={46} style={{ color: "#f87171", marginBottom: 14 }} />
          <h1 style={{ color: "#f8fafc", fontSize: "1.4rem", marginBottom: 10 }}>Access disabled</h1>
          <p style={{ color: "#94a3b8", marginBottom: 20 }}>
            Your account has been disabled by an administrator. Contact your admin to restore access.
          </p>
          <button type="button" className="btn-secondary" onClick={onLogout} style={{ justifyContent: "center" }}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`shell${compactRail ? " shell-rail" : ""}`}>
      <aside className="sidebar">
        <div className="brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Labelpro" className="brand-logo" />
        </div>
        <nav className="sidebar-nav" aria-label="Main">
          {nav.map(({ href, label: navLabel, icon: Icon }) => (
            <Link key={href} href={href} aria-label={navLabel} title={navLabel} className={`side-link${router.pathname === href ? " active" : ""}`}>
              <Icon size={18} /> <span className="side-link-label">{navLabel}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="user-chip">
            <span className="avatar" aria-hidden="true">{initial}</span>
            <span className="email" title={user?.email}>
              {label}
              {admin && <span className="badge" style={{ marginLeft: 6, fontSize: 10, padding: "1px 7px" }}>Admin</span>}
            </span>
          </div>
          <button type="button" className="btn-secondary btn-small" onClick={onLogout} aria-label="Logout" title="Logout" style={{ justifyContent: "center" }}>
            <LogOut size={15} /> <span className="rail-hide">Logout</span>
          </button>
        </div>
      </aside>
      <main className="shell-main">{children}</main>
    </div>
  );
}
