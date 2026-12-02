import React from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function LandingPage() {
  return (
    <div style={styles.root}>
      <Navbar />

      {/* ── HERO ─────────────────────────────────────── */}
      <section style={styles.hero}>
        <div style={styles.heroBg} />
        <div style={styles.heroContent}>
          <div style={styles.badge}>Fashion · Commerce · Delivery</div>
          <h1 style={styles.heroTitle}>
            India's Premium<br />
            <span style={styles.gold}>Fashion Marketplace</span>
          </h1>
          <p style={styles.heroSub}>
            One platform connecting customers, sellers, and delivery partners.
            Shop exclusive fashion, grow your brand, and earn on every delivery.
          </p>
          <div style={styles.heroCta}>
            <a href="#how-it-works" style={styles.primaryBtn}>Get Started →</a>
            <a href="#features" style={styles.ghostBtn}>Explore Features</a>
          </div>
          <div style={styles.stats}>
            {[["10K+", "Products"], ["500+", "Sellers"], ["50K+", "Customers"], ["1K+", "Deliveries / Day"]].map(([n, l]) => (
              <div key={l} style={styles.stat}>
                <span style={styles.statNum}>{n}</span>
                <span style={styles.statLabel}>{l}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={styles.heroVisual}>
          <img src="/logo.png" alt="VASTRIO" style={styles.heroLogo} />
          <div style={styles.glow} />
        </div>
      </section>

      {/* ── ROLES ────────────────────────────────────── */}
      <section id="features" style={styles.section}>
        <div style={styles.container}>
          <p style={styles.sectionTag}>WHO IS IT FOR</p>
          <h2 style={styles.sectionTitle}>Built for Every Role</h2>
          <p style={styles.sectionSub}>VASTRIO is a unified platform with tailored experiences for all three sides of fashion commerce.</p>
          <div style={styles.roleGrid}>
            {roles.map((r) => (
              <div key={r.title} style={styles.roleCard}>
                <div style={{ ...styles.roleIcon, background: r.color }}>{r.icon}</div>
                <h3 style={styles.roleTitle}>{r.title}</h3>
                <p style={styles.roleDesc}>{r.desc}</p>
                <ul style={styles.roleList}>
                  {r.points.map((p) => <li key={p} style={styles.roleItem}>✓ {p}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────────────── */}
      <section style={{ ...styles.section, background: "#0E0B1E" }}>
        <div style={styles.container}>
          <p style={styles.sectionTag}>PLATFORM HIGHLIGHTS</p>
          <h2 style={styles.sectionTitle}>Why Choose VASTRIO?</h2>
          <div style={styles.featureGrid}>
            {features.map((f) => (
              <div key={f.title} style={styles.featureCard}>
                <div style={styles.featureIcon}>{f.icon}</div>
                <h4 style={styles.featureTitle}>{f.title}</h4>
                <p style={styles.featureDesc}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────── */}
      <section id="how-it-works" style={styles.section}>
        <div style={styles.container}>
          <p style={styles.sectionTag}>PROCESS</p>
          <h2 style={styles.sectionTitle}>How It Works</h2>
          <div style={styles.stepsGrid}>
            {steps.map((s, i) => (
              <div key={s.title} style={styles.step}>
                <div style={styles.stepNum}>{String(i + 1).padStart(2, "0")}</div>
                <div style={styles.stepIcon}>{s.icon}</div>
                <h4 style={styles.stepTitle}>{s.title}</h4>
                <p style={styles.stepDesc}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECURITY ─────────────────────────────────── */}
      <section style={{ ...styles.section, background: "#0E0B1E" }}>
        <div style={styles.container}>
          <p style={styles.sectionTag}>SECURITY & TRUST</p>
          <h2 style={styles.sectionTitle}>Enterprise-Grade Security</h2>
          <div style={styles.securityGrid}>
            {security.map((s) => (
              <div key={s.title} style={styles.secCard}>
                <span style={styles.secIcon}>{s.icon}</span>
                <div>
                  <h4 style={styles.secTitle}>{s.title}</h4>
                  <p style={styles.secDesc}>{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────── */}
      <section style={styles.ctaSection}>
        <div style={styles.ctaInner}>
          <h2 style={styles.ctaTitle}>Ready to Join VASTRIO?</h2>
          <p style={styles.ctaSub}>Download the app and start shopping, selling, or delivering today.</p>
          <div style={styles.heroCta}>
            <a href="#" style={styles.primaryBtn}>Download App</a>
            <Link to="/login" style={styles.ghostBtn}>Admin Portal</Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────── */}
      <footer style={styles.footer}>
        <div style={styles.footerInner}>
          <div style={styles.footerBrand}>
            <img src="/logo.png" alt="VASTRIO" style={{ height: 36, objectFit: "contain" }} />
            <p style={styles.footerTagline}>India's Premium Fashion Marketplace</p>
          </div>
          <div style={styles.footerLinks}>
            <div style={styles.footerCol}>
              <p style={styles.footerColTitle}>Platform</p>
              <a href="#features" style={styles.footerLink}>Features</a>
              <a href="#how-it-works" style={styles.footerLink}>How It Works</a>
              <Link to="/login" style={styles.footerLink}>Admin Login</Link>
            </div>
            <div style={styles.footerCol}>
              <p style={styles.footerColTitle}>Legal</p>
              <Link to="/terms" style={styles.footerLink}>Terms of Service</Link>
              <Link to="/privacy" style={styles.footerLink}>Privacy Policy</Link>
            </div>
            <div style={styles.footerCol}>
              <p style={styles.footerColTitle}>Contact</p>
              <a href="mailto:support@vastrio.in" style={styles.footerLink}>support@vastrio.in</a>
              <a href="tel:+917093365129" style={styles.footerLink}>+91 70933 65129</a>
            </div>
          </div>
        </div>
        <div style={styles.footerBottom}>
          <p style={styles.footerCopy}>© {new Date().getFullYear()} VASTRIO. All rights reserved.</p>
          <p style={styles.footerCopy}>Made with ♥ in India</p>
        </div>
      </footer>
    </div>
  );
}

const roles = [
  {
    title: "Customer",
    icon: "🛍️",
    color: "linear-gradient(135deg,#5A18CE,#9B6EFF)",
    desc: "Discover and shop exclusive fashion from verified Indian sellers.",
    points: ["Browse 10,000+ products", "Real-time order tracking", "Secure checkout via Razorpay", "Easy returns & refunds"],
  },
  {
    title: "Seller",
    icon: "🏪",
    color: "linear-gradient(135deg,#B8860B,#D4AF37)",
    desc: "List your products and reach thousands of fashion-forward buyers.",
    points: ["Simple product listing", "Inventory management", "Sales analytics dashboard", "Instant payouts"],
  },
  {
    title: "Delivery Partner",
    icon: "🚴",
    color: "linear-gradient(135deg,#0D6E6E,#00B4B4)",
    desc: "Earn by delivering fashion orders across your city.",
    points: ["Flexible working hours", "Live route navigation", "Per-delivery earnings", "Weekly settlements"],
  },
];

const features = [
  { icon: "🔐", title: "Role-Based Access", desc: "Separate secure portals for customers, sellers, delivery partners, and admins." },
  { icon: "📱", title: "Cross-Platform App", desc: "One React Native app works on both Android and iOS seamlessly." },
  { icon: "⚡", title: "Real-Time Tracking", desc: "Live order and delivery tracking powered by Google Maps SDK." },
  { icon: "💳", title: "Secure Payments", desc: "Razorpay integration with UPI, cards, net banking, and wallets." },
  { icon: "🔔", title: "Push Notifications", desc: "Instant order updates via Firebase Cloud Messaging." },
  { icon: "📦", title: "Smart Inventory", desc: "Sellers get real-time low-stock alerts and automated reorder suggestions." },
  { icon: "📊", title: "Analytics", desc: "Rich dashboards showing sales, revenue, delivery performance, and trends." },
  { icon: "🌐", title: "Indian-First Design", desc: "Built for Indian addresses, mobile numbers, and payment preferences." },
];

const steps = [
  { icon: "📲", title: "Download the App", desc: "Available on Android and iOS. Create your account in under 2 minutes." },
  { icon: "🧑‍💼", title: "Choose Your Role", desc: "Sign up as a customer to shop, a seller to list products, or a delivery partner to earn." },
  { icon: "✅", title: "Verify & Get Started", desc: "Complete OTP verification and you're live. Shop, sell, or deliver instantly." },
  { icon: "💰", title: "Grow & Earn", desc: "Sellers grow their business; delivery partners earn daily; customers get the best fashion deals." },
];

const security = [
  { icon: "🔑", title: "JWT Authentication", desc: "15-minute access tokens with 30-day rotating refresh tokens." },
  { icon: "🛡️", title: "OWASP Hardened", desc: "OWASP API Top 10 and Mobile Top 10 tested on every release." },
  { icon: "🔒", title: "End-to-End Encrypted", desc: "All data in transit secured with TLS 1.3. OTPs hashed with SHA-256." },
  { icon: "🏦", title: "PCI-DSS Payments", desc: "Payments handled by Razorpay — fully PCI-DSS compliant." },
  { icon: "📋", title: "Role-Based Control", desc: "Granular RBAC ensures each user only accesses what they're authorised for." },
  { icon: "☁️", title: "AWS S3 Storage", desc: "Media files stored securely on AWS S3 with signed URL access." },
];

const styles: Record<string, React.CSSProperties> = {
  root: { background: "#0C0917", color: "#EDE9FA", fontFamily: "Inter, system-ui, sans-serif", overflowX: "hidden" },
  gold: { color: "#D4AF37" },

  /* Hero */
  hero: {
    minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "120px 8% 80px", position: "relative", gap: 48,
  },
  heroBg: {
    position: "absolute", inset: 0,
    background: "radial-gradient(ellipse 60% 70% at 70% 50%, rgba(90,24,206,0.18) 0%, transparent 70%)",
    pointerEvents: "none",
  },
  heroContent: { flex: 1, maxWidth: 620, position: "relative" },
  badge: {
    display: "inline-block", padding: "6px 16px", borderRadius: 100,
    border: "1px solid rgba(212,175,55,0.4)", color: "#D4AF37",
    fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase",
    marginBottom: 24,
  },
  heroTitle: { fontSize: "clamp(36px,5vw,64px)", fontWeight: 900, lineHeight: 1.1, margin: "0 0 20px" },
  heroSub: { fontSize: 18, color: "#857AA8", lineHeight: 1.7, marginBottom: 36 },
  heroCta: { display: "flex", gap: 16, flexWrap: "wrap" as const, marginBottom: 56 },
  primaryBtn: {
    padding: "14px 32px", borderRadius: 10, background: "#5A18CE",
    color: "#fff", fontSize: 15, fontWeight: 700, textDecoration: "none",
    transition: "opacity 0.2s",
  },
  ghostBtn: {
    padding: "14px 32px", borderRadius: 10,
    border: "1.5px solid #2A1F44", color: "#9B6EFF",
    fontSize: 15, fontWeight: 600, textDecoration: "none",
  },
  stats: { display: "flex", gap: 32, flexWrap: "wrap" as const },
  stat: { display: "flex", flexDirection: "column" as const, gap: 2 },
  statNum: { fontSize: 28, fontWeight: 900, color: "#EDE9FA" },
  statLabel: { fontSize: 12, color: "#857AA8", fontWeight: 500 },
  heroVisual: {
    flex: "0 0 auto", display: "flex", alignItems: "center", justifyContent: "center",
    position: "relative",
  },
  heroLogo: { width: 280, maxWidth: "100%", position: "relative", zIndex: 1 },
  glow: {
    position: "absolute", width: 350, height: 350, borderRadius: "50%",
    background: "radial-gradient(circle, rgba(90,24,206,0.25) 0%, transparent 70%)",
    filter: "blur(40px)",
  },

  /* Sections */
  section: { padding: "96px 8%" },
  container: { maxWidth: 1200, margin: "0 auto" },
  sectionTag: {
    fontSize: 11, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase" as const,
    color: "#9B6EFF", marginBottom: 12,
  },
  sectionTitle: { fontSize: "clamp(28px,4vw,44px)", fontWeight: 900, margin: "0 0 16px" },
  sectionSub: { fontSize: 16, color: "#857AA8", maxWidth: 560, lineHeight: 1.7, marginBottom: 56 },

  /* Roles */
  roleGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 24 },
  roleCard: {
    background: "#150F28", border: "1px solid #2A1F44", borderRadius: 16,
    padding: 32, transition: "border-color 0.2s",
  },
  roleIcon: {
    width: 56, height: 56, borderRadius: 14, display: "flex",
    alignItems: "center", justifyContent: "center", fontSize: 28, marginBottom: 20,
  },
  roleTitle: { fontSize: 20, fontWeight: 800, margin: "0 0 10px" },
  roleDesc: { fontSize: 14, color: "#857AA8", lineHeight: 1.65, marginBottom: 20 },
  roleList: { listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column" as const, gap: 8 },
  roleItem: { fontSize: 13, color: "#9B6EFF", fontWeight: 500 },

  /* Features */
  featureGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20, marginTop: 48 },
  featureCard: {
    background: "#120D24", border: "1px solid #1E1535", borderRadius: 14,
    padding: "24px 20px",
  },
  featureIcon: { fontSize: 28, marginBottom: 14 },
  featureTitle: { fontSize: 15, fontWeight: 700, margin: "0 0 8px" },
  featureDesc: { fontSize: 13, color: "#6B5F8A", lineHeight: 1.65, margin: 0 },

  /* Steps */
  stepsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 24, marginTop: 48 },
  step: {
    background: "#150F28", border: "1px solid #2A1F44", borderRadius: 14,
    padding: 28, position: "relative" as const,
  },
  stepNum: {
    fontSize: 48, fontWeight: 900, color: "rgba(90,24,206,0.15)",
    position: "absolute" as const, top: 16, right: 20, lineHeight: 1,
  },
  stepIcon: { fontSize: 32, marginBottom: 16 },
  stepTitle: { fontSize: 16, fontWeight: 700, margin: "0 0 10px" },
  stepDesc: { fontSize: 13, color: "#857AA8", lineHeight: 1.65, margin: 0 },

  /* Security */
  securityGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16, marginTop: 48 },
  secCard: {
    display: "flex", gap: 16, alignItems: "flex-start",
    background: "#120D24", border: "1px solid #1E1535", borderRadius: 12, padding: "20px 24px",
  },
  secIcon: { fontSize: 24, flexShrink: 0 },
  secTitle: { fontSize: 14, fontWeight: 700, margin: "0 0 4px" },
  secDesc: { fontSize: 13, color: "#6B5F8A", margin: 0, lineHeight: 1.6 },

  /* CTA */
  ctaSection: {
    padding: "96px 8%",
    background: "linear-gradient(135deg, #150F28 0%, #1C1040 50%, #150F28 100%)",
    textAlign: "center" as const,
    borderTop: "1px solid #2A1F44",
    borderBottom: "1px solid #2A1F44",
  },
  ctaInner: { maxWidth: 600, margin: "0 auto" },
  ctaTitle: { fontSize: "clamp(28px,4vw,44px)", fontWeight: 900, marginBottom: 16 },
  ctaSub: { fontSize: 16, color: "#857AA8", marginBottom: 36, lineHeight: 1.7 },

  /* Footer */
  footer: { background: "#080612", padding: "60px 8% 32px" },
  footerInner: {
    maxWidth: 1200, margin: "0 auto",
    display: "flex", justifyContent: "space-between", flexWrap: "wrap" as const, gap: 40, paddingBottom: 48,
    borderBottom: "1px solid #1E1535",
  },
  footerBrand: { maxWidth: 220 },
  footerTagline: { fontSize: 13, color: "#4A3D6A", marginTop: 12, lineHeight: 1.6 },
  footerLinks: { display: "flex", gap: 48, flexWrap: "wrap" as const },
  footerCol: { display: "flex", flexDirection: "column" as const, gap: 10 },
  footerColTitle: { fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", color: "#9B6EFF", textTransform: "uppercase" as const, marginBottom: 4 },
  footerLink: { color: "#4A3D6A", textDecoration: "none", fontSize: 13, transition: "color 0.2s" },
  footerBottom: {
    maxWidth: 1200, margin: "24px auto 0",
    display: "flex", justifyContent: "space-between", flexWrap: "wrap" as const, gap: 8,
  },
  footerCopy: { fontSize: 12, color: "#2E2548", margin: 0 },
};
