import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    { label: "Features", href: "/#features" },
    { label: "How It Works", href: "/#how-it-works" },
    { label: "Terms", href: "/terms" },
    { label: "Privacy", href: "/privacy" },
  ];

  return (
    <nav style={{ ...styles.nav, ...(scrolled ? styles.navScrolled : {}) }}>
      <div style={styles.inner}>
        <Link to="/" style={styles.brand}>
          <img src="/logo.png" alt="VASTRIO" style={styles.logo} />
        </Link>

        {/* Desktop links */}
        <div style={styles.links}>
          {navLinks.map((l) => (
            <a key={l.label} href={l.href} style={styles.link}>
              {l.label}
            </a>
          ))}
        </div>

        <div style={styles.actions}>
          <Link to="/login" style={styles.adminBtn}>Admin Login</Link>
        </div>

        {/* Mobile hamburger */}
        <button style={styles.hamburger} onClick={() => setMenuOpen(!menuOpen)}>
          <span style={{ ...styles.bar, ...(menuOpen ? styles.barTop : {}) }} />
          <span style={{ ...styles.bar, ...(menuOpen ? styles.barMid : {}) }} />
          <span style={{ ...styles.bar, ...(menuOpen ? styles.barBot : {}) }} />
        </button>
      </div>

      {menuOpen && (
        <div style={styles.mobileMenu}>
          {navLinks.map((l) => (
            <a key={l.label} href={l.href} style={styles.mobileLink} onClick={() => setMenuOpen(false)}>
              {l.label}
            </a>
          ))}
          <Link to="/login" style={styles.mobileAdminBtn} onClick={() => setMenuOpen(false)}>
            Admin Login
          </Link>
        </div>
      )}
    </nav>
  );
}

const styles: Record<string, React.CSSProperties> = {
  nav: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    transition: "background 0.3s, box-shadow 0.3s",
    padding: "0 24px",
  },
  navScrolled: {
    background: "rgba(12,9,23,0.95)",
    backdropFilter: "blur(12px)",
    boxShadow: "0 1px 0 rgba(155,110,255,0.15)",
  },
  inner: {
    maxWidth: 1200,
    margin: "0 auto",
    height: 68,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: { display: "flex", alignItems: "center", textDecoration: "none" },
  logo: { height: 40, objectFit: "contain" },
  links: { display: "flex", gap: 32, alignItems: "center" },
  link: {
    color: "#857AA8",
    textDecoration: "none",
    fontSize: 14,
    fontWeight: 500,
    transition: "color 0.2s",
  },
  actions: { display: "flex", gap: 12, alignItems: "center" },
  adminBtn: {
    padding: "8px 20px",
    borderRadius: 8,
    border: "1.5px solid #5A18CE",
    color: "#9B6EFF",
    fontSize: 14,
    fontWeight: 600,
    textDecoration: "none",
    transition: "background 0.2s",
  },
  hamburger: {
    display: "none",
    flexDirection: "column",
    gap: 5,
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 4,
  },
  bar: {
    display: "block",
    width: 24,
    height: 2,
    background: "#857AA8",
    borderRadius: 2,
    transition: "transform 0.2s, opacity 0.2s",
  },
  barTop: { transform: "translateY(7px) rotate(45deg)" },
  barMid: { opacity: 0 },
  barBot: { transform: "translateY(-7px) rotate(-45deg)" },
  mobileMenu: {
    display: "flex",
    flexDirection: "column",
    gap: 0,
    background: "#150F28",
    borderTop: "1px solid #2A1F44",
  },
  mobileLink: {
    padding: "16px 24px",
    color: "#857AA8",
    textDecoration: "none",
    fontSize: 15,
    borderBottom: "1px solid #1E1535",
  },
  mobileAdminBtn: {
    padding: "16px 24px",
    color: "#9B6EFF",
    textDecoration: "none",
    fontSize: 15,
    fontWeight: 600,
  },
};
