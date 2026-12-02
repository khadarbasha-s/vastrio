import React from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function TermsPage() {
  return (
    <div style={styles.root}>
      <Navbar />
      <div style={styles.hero}>
        <p style={styles.tag}>LEGAL</p>
        <h1 style={styles.title}>Terms of Service</h1>
        <p style={styles.meta}>Effective Date: 1 January 2025 &nbsp;·&nbsp; Last Updated: 27 November 2025</p>
      </div>

      <div style={styles.body}>
        <div style={styles.container}>

          <Section title="1. Acceptance of Terms">
            By downloading, accessing, or using the VASTRIO application or website (the "Platform"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, do not use the Platform. VASTRIO ("we", "our", or "us") reserves the right to modify these Terms at any time. Continued use of the Platform after any modification constitutes acceptance of the updated Terms.
          </Section>

          <Section title="2. Eligibility">
            You must be at least 18 years of age to use the Platform. By using the Platform, you represent and warrant that you meet this requirement and that you have the legal capacity to enter into these Terms. If you are using the Platform on behalf of a business entity, you represent that you have the authority to bind that entity.
          </Section>

          <Section title="3. User Roles and Accounts">
            VASTRIO offers three user roles on its mobile application:
            <ul>
              <li><strong>Customer:</strong> May browse, purchase, and track fashion products.</li>
              <li><strong>Seller:</strong> May list, manage, and sell products subject to our Seller Policy.</li>
              <li><strong>Delivery Partner:</strong> May accept and fulfil delivery assignments.</li>
            </ul>
            You are responsible for maintaining the confidentiality of your account credentials. You must immediately notify us of any unauthorised use of your account. VASTRIO is not liable for any loss or damage arising from unauthorised account access.
          </Section>

          <Section title="4. Seller Obligations">
            Sellers agree to: (a) provide accurate product descriptions, images, and pricing; (b) maintain sufficient inventory for listed products; (c) fulfil orders within the stipulated dispatch time; (d) comply with applicable Indian laws including the Consumer Protection Act 2019 and the Legal Metrology Act 2009; and (e) not list prohibited, counterfeit, or infringing products. VASTRIO reserves the right to remove listings or suspend accounts that violate these obligations.
          </Section>

          <Section title="5. Payments and Fees">
            All transactions on the Platform are processed through Razorpay, a PCI-DSS compliant payment gateway. VASTRIO charges a platform commission on each completed sale. Commission rates are communicated to sellers at the time of registration and may be updated with 30 days' notice. Customer payments are released to sellers after the return window has lapsed. VASTRIO is not responsible for any bank charges, taxes, or duties applicable to transactions.
          </Section>

          <Section title="6. Delivery">
            Delivery services are provided by VASTRIO's business-owned delivery pool. Estimated delivery timelines are indicative only and are not guaranteed. VASTRIO will make reasonable efforts to ensure timely delivery but is not liable for delays caused by natural disasters, strikes, or other force majeure events.
          </Section>

          <Section title="7. Returns and Refunds">
            Customers may raise a return request within 7 days of delivery for eligible products. Products must be unused, in original packaging, and accompanied by original tags. Refunds are processed within 5–7 business days to the original payment method. Categories excluded from returns include innerwear, swimwear, and customised products.
          </Section>

          <Section title="8. Intellectual Property">
            All content on the Platform — including the VASTRIO name, logo, trademarks, graphics, and software — is the exclusive property of VASTRIO and is protected under applicable intellectual property laws. You may not reproduce, distribute, or create derivative works without prior written consent. User-generated content (product photos, reviews) remains owned by the creator but grants VASTRIO a worldwide, royalty-free licence to display and promote it on the Platform.
          </Section>

          <Section title="9. Prohibited Conduct">
            You agree not to: (a) use the Platform for any unlawful purpose; (b) post false, misleading, or fraudulent information; (c) attempt to gain unauthorised access to other accounts or Platform systems; (d) engage in price manipulation, bid-rigging, or other anti-competitive practices; (e) use automated bots, scrapers, or scripts without written permission; or (f) harass, abuse, or harm other users.
          </Section>

          <Section title="10. Limitation of Liability">
            To the maximum extent permitted by law, VASTRIO's total liability for any claim arising out of or related to the Platform shall not exceed the amount you paid to VASTRIO in the 90 days preceding the claim. VASTRIO shall not be liable for any indirect, incidental, special, or consequential damages, including loss of profits, data, or goodwill.
          </Section>

          <Section title="11. Governing Law and Disputes">
            These Terms are governed by the laws of India. Any dispute arising from or related to these Terms shall be subject to the exclusive jurisdiction of the courts in Hyderabad, Telangana, India. VASTRIO encourages resolving disputes amicably through our support team before initiating legal proceedings.
          </Section>

          <Section title="12. Contact">
            For questions about these Terms, contact us at:
            <br /><br />
            <strong>VASTRIO</strong><br />
            Email: <a href="mailto:legal@vastrio.in" style={styles.link}>legal@vastrio.in</a><br />
            Phone: <a href="tel:+917093365129" style={styles.link}>+91 70933 65129</a>
          </Section>

          <div style={styles.nav}>
            <Link to="/" style={styles.backLink}>← Back to Home</Link>
            <Link to="/privacy" style={styles.nextLink}>Privacy Policy →</Link>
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
