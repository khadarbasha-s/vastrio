import React from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function PrivacyPage() {
  return (
    <div style={styles.root}>
      <Navbar />
      <div style={styles.hero}>
        <p style={styles.tag}>LEGAL</p>
        <h1 style={styles.title}>Privacy Policy</h1>
        <p style={styles.meta}>Effective Date: 1 January 2025 &nbsp;·&nbsp; Last Updated: 27 November 2025</p>
      </div>

      <div style={styles.body}>
        <div style={styles.container}>

          <Section title="1. Introduction">
            VASTRIO ("we", "our", "us") is committed to protecting your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use the VASTRIO Platform (mobile application and website). Please read this policy carefully. By using the Platform, you consent to the practices described here.
          </Section>

          <Section title="2. Information We Collect">
            We collect the following categories of information:
            <ul>
              <li><strong>Identity Data:</strong> Name, mobile number, email address, and profile photo.</li>
              <li><strong>Transaction Data:</strong> Order history, payment method type (not card details), delivery addresses.</li>
              <li><strong>Device Data:</strong> Device type, operating system, IP address, app version, and push notification token.</li>
              <li><strong>Location Data:</strong> Approximate or precise GPS location (only during delivery tracking or when you search nearby sellers). Location access requires your explicit permission.</li>
              <li><strong>Usage Data:</strong> Pages viewed, search queries, time spent, and feature interactions.</li>
              <li><strong>Communications:</strong> Support tickets, review content, and messages submitted through the Platform.</li>
            </ul>
            We do not collect full payment card numbers. All payment processing is handled by Razorpay under their own privacy and PCI-DSS compliance framework.
          </Section>

          <Section title="3. How We Use Your Information">
            We use your information to:
            <ul>
              <li>Create and manage your account and authenticate your identity.</li>
              <li>Process orders, payments, and returns.</li>
              <li>Match delivery partners with orders using location data.</li>
              <li>Send transactional notifications (order confirmation, delivery updates, OTPs).</li>
              <li>Personalise product recommendations and search results.</li>
              <li>Detect and prevent fraud, abuse, and security incidents.</li>
              <li>Comply with legal obligations under Indian law (IT Act 2000, Consumer Protection Act 2019).</li>
              <li>Improve the Platform through analytics and A/B testing.</li>
            </ul>
          </Section>

          <Section title="4. How We Share Your Information">
            We do not sell your personal data. We share data only in the following circumstances:
            <ul>
              <li><strong>With Sellers:</strong> Your name, delivery address, and order details are shared with the seller fulfilling your order.</li>
              <li><strong>With Delivery Partners:</strong> Your name, delivery address, and phone number (masked) are shared for delivery coordination.</li>
              <li><strong>Service Providers:</strong> Razorpay (payments), AWS (cloud storage), Firebase (push notifications), Twilio (SMS OTP), and Google Maps (navigation) — each bound by data processing agreements.</li>
              <li><strong>Legal Authorities:</strong> When required by Indian law, court order, or government directive.</li>
            </ul>
          </Section>

          <Section title="5. Data Retention">
            We retain your personal data for as long as your account is active or as needed to provide services. If you delete your account, we delete or anonymise your personal data within 30 days, except where retention is required by law (e.g., GST records for 7 years, transaction logs for 5 years under RBI guidelines).
          </Section>

          <Section title="6. Data Security">
            We implement industry-standard security measures including:
            <ul>
              <li>TLS 1.3 encryption for all data in transit.</li>
              <li>AES-256 encryption for sensitive data at rest.</li>
              <li>SHA-256 hashing for OTPs and authentication tokens.</li>
              <li>Role-Based Access Control (RBAC) restricting internal data access.</li>
              <li>Regular OWASP-based security audits on every release.</li>
            </ul>
            While we strive to protect your data, no system is perfectly secure. Please notify us immediately at <a href="mailto:security@vastrio.in" style={styles.link}>security@vastrio.in</a> if you suspect any unauthorised access.
          </Section>

          <Section title="7. Your Rights">
            Under applicable Indian data protection laws, you have the right to:
            <ul>
              <li><strong>Access:</strong> Request a copy of the personal data we hold about you.</li>
              <li><strong>Correction:</strong> Request correction of inaccurate or incomplete data.</li>
              <li><strong>Deletion:</strong> Request deletion of your account and personal data.</li>
              <li><strong>Portability:</strong> Receive your data in a structured, machine-readable format.</li>
              <li><strong>Withdraw Consent:</strong> Withdraw consent for non-essential data processing (e.g., marketing).</li>
            </ul>
            To exercise any of these rights, contact us at <a href="mailto:privacy@vastrio.in" style={styles.link}>privacy@vastrio.in</a>. We will respond within 30 days.
          </Section>

          <Section title="8. Cookies and Tracking">
            The VASTRIO web admin panel uses session cookies for authentication. The mobile app does not use browser cookies but may use device identifiers and analytics SDKs. You can clear app data from your device settings at any time. We do not use third-party advertising cookies.
          </Section>

          <Section title="9. Children's Privacy">
            The Platform is not directed at individuals under 18 years of age. We do not knowingly collect personal information from minors. If we learn we have collected data from a minor without parental consent, we will delete it promptly.
          </Section>

          <Section title="10. Changes to This Policy">
            We may update this Privacy Policy from time to time. We will notify you of material changes via in-app notification or email at least 14 days before the change takes effect. Your continued use of the Platform after the effective date constitutes acceptance of the updated policy.
          </Section>

          <Section title="11. Contact Us">
            For privacy-related queries or to exercise your rights:
            <br /><br />
            <strong>VASTRIO — Data Protection Officer</strong><br />
            Email: <a href="mailto:privacy@vastrio.in" style={styles.link}>privacy@vastrio.in</a><br />
            Phone: <a href="tel:+917093365129" style={styles.link}>+91 70933 65129</a>
          </Section>

          <div style={styles.nav}>
            <Link to="/terms" style={styles.backLink}>← Terms of Service</Link>
            <Link to="/" style={styles.nextLink}>Back to Home →</Link>
          </div>
        </div>
      </div>

      <footer style={styles.footer}>
        <p style={styles.footerText}>© {new Date().getFullYear()} VASTRIO. All rights reserved.</p>
      </footer>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: "#EDE9FA", marginBottom: 12 }}>{title}</h2>
      <div style={{ fontSize: 15, color: "#857AA8", lineHeight: 1.8 }}>{children}</div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: { background: "#0C0917", color: "#EDE9FA", fontFamily: "Inter, system-ui, sans-serif", minHeight: "100vh" },
  hero: {
    padding: "140px 8% 60px",
    borderBottom: "1px solid #1E1535",
    background: "linear-gradient(180deg, #100C20 0%, #0C0917 100%)",
  },
  tag: { fontSize: 11, fontWeight: 700, letterSpacing: "0.18em", color: "#9B6EFF", textTransform: "uppercase", marginBottom: 12 },
  title: { fontSize: "clamp(32px,5vw,52px)", fontWeight: 900, margin: "0 0 12px" },
  meta: { fontSize: 13, color: "#4A3D6A" },
  body: { padding: "64px 8%" },
  container: { maxWidth: 760, margin: "0 auto" },
  link: { color: "#9B6EFF", textDecoration: "none" },
  nav: { display: "flex", justifyContent: "space-between", marginTop: 48, paddingTop: 32, borderTop: "1px solid #1E1535" },
  backLink: { color: "#857AA8", textDecoration: "none", fontSize: 14 },
  nextLink: { color: "#9B6EFF", textDecoration: "none", fontSize: 14, fontWeight: 600 },
  footer: { padding: "24px 8%", borderTop: "1px solid #1E1535", textAlign: "center" },
  footerText: { fontSize: 12, color: "#2E2548", margin: 0 },
};
