import type { LoaderFunctionArgs } from "@remix-run/node";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  return null;
};

export default function PrivacyPolicy() {
  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: "40px 20px", fontFamily: "Inter, -apple-system, sans-serif", color: "#1a1a2e", lineHeight: 1.7 }}>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Privacy Policy</h1>
      <p style={{ color: "#6b7280", marginBottom: 32 }}>Last updated: March 17, 2026</p>

      <p>
        Project Lighthouse ("we", "our", "the app") is operated by UNTH.AI. This privacy policy
        explains how we collect, use, and protect your data when you use our Shopify application.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 32 }}>1. What Data We Collect</h2>
      <p>When you install and use Project Lighthouse, we access the following data from your Shopify store:</p>
      <ul>
        <li><strong>Product data</strong> — titles, descriptions, tags, variants, prices, barcodes (GTINs/SKUs), metafields, images, and media. This is used to perform AI readability audits.</li>
        <li><strong>Store information</strong> — your store domain (e.g., your-store.myshopify.com). Used to identify your store and cache audit results.</li>
        <li><strong>Session data</strong> — Shopify OAuth access tokens, required to authenticate API requests on your behalf.</li>
      </ul>

      <h2 style={{ fontSize: 20, marginTop: 32 }}>2. What Data We Do NOT Collect</h2>
      <ul>
        <li>We do <strong>not</strong> collect customer personal data (names, emails, addresses, payment info)</li>
        <li>We do <strong>not</strong> collect order or transaction data</li>
        <li>We do <strong>not</strong> collect visitor or analytics data from your storefront</li>
        <li>We do <strong>not</strong> sell, rent, or share your data with third parties for marketing</li>
      </ul>

      <h2 style={{ fontSize: 20, marginTop: 32 }}>3. How We Use Your Data</h2>
      <ul>
        <li><strong>Audit scoring</strong> — We analyze your product data against UCP (Universal Commerce Protocol) and ACP (Agentic Commerce Protocol) standards to generate AI readability scores.</li>
        <li><strong>AI analysis</strong> — Product data (titles, descriptions, images) is sent to Google Gemini AI for semantic analysis and AI shopper simulations. Google's AI processes this data according to their <a href="https://ai.google.dev/gemini-api/terms" style={{ color: "#0ea5e9" }}>Gemini API Terms of Service</a>.</li>
        <li><strong>Caching</strong> — Audit results are stored in our database to avoid re-processing and to show audit history and score comparisons.</li>
        <li><strong>Metafield updates</strong> — When you click "Apply Fix", we write UCP-compliant metafields to your products via the Shopify Admin API. This only happens when you explicitly confirm the action.</li>
      </ul>

      <h2 style={{ fontSize: 20, marginTop: 32 }}>4. Data Storage & Security</h2>
      <ul>
        <li>Data is stored on secure servers hosted by Hostinger (EU/Singapore data centers)</li>
        <li>All connections are encrypted via TLS/HTTPS</li>
        <li>Database access is restricted and credentials are encrypted</li>
        <li>Shopify OAuth tokens are stored securely and used only for API authentication</li>
        <li>We implement rate limiting, input validation, and SSRF protection</li>
      </ul>

      <h2 style={{ fontSize: 20, marginTop: 32 }}>5. Third-Party Services</h2>
      <p>We use the following third-party services to operate the app:</p>
      <ul>
        <li><strong>Shopify</strong> — Store authentication and product data access (<a href="https://www.shopify.com/legal/privacy" style={{ color: "#0ea5e9" }}>Shopify Privacy Policy</a>)</li>
        <li><strong>Google Gemini AI</strong> — Product semantic analysis and AI shopper simulations (<a href="https://ai.google.dev/gemini-api/terms" style={{ color: "#0ea5e9" }}>Google AI Terms</a>)</li>
      </ul>
      <p>We do not use any advertising, tracking, or analytics third-party services.</p>

      <h2 style={{ fontSize: 20, marginTop: 32 }}>6. Data Retention</h2>
      <ul>
        <li>Audit results are retained for as long as the app is installed</li>
        <li>When you uninstall the app, all your data (sessions, audit results, logs) is permanently deleted within 48 hours, in compliance with Shopify's GDPR requirements</li>
        <li>You can request data deletion at any time by contacting us</li>
      </ul>

      <h2 style={{ fontSize: 20, marginTop: 32 }}>7. GDPR & Data Rights</h2>
      <p>If you are in the European Economic Area (EEA), you have the right to:</p>
      <ul>
        <li><strong>Access</strong> your data — request a copy of what we store</li>
        <li><strong>Rectify</strong> inaccurate data</li>
        <li><strong>Delete</strong> your data (or uninstall the app)</li>
        <li><strong>Restrict</strong> processing of your data</li>
        <li><strong>Data portability</strong> — receive your data in a structured format</li>
      </ul>
      <p>To exercise these rights, contact us at the email below.</p>

      <h2 style={{ fontSize: 20, marginTop: 32 }}>8. CCPA Compliance</h2>
      <p>
        If you are a California resident, you have the right to know what personal information
        we collect, request deletion, and opt out of data sales. We do not sell personal information.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 32 }}>9. Children's Privacy</h2>
      <p>
        Project Lighthouse is a business tool for Shopify merchants. We do not knowingly
        collect data from children under 13.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 32 }}>10. Changes to This Policy</h2>
      <p>
        We may update this privacy policy from time to time. Changes will be posted on this page
        with an updated "Last updated" date. Continued use of the app after changes constitutes
        acceptance of the updated policy.
      </p>

      <h2 style={{ fontSize: 20, marginTop: 32 }}>11. Contact Us</h2>
      <p>
        If you have questions about this privacy policy or your data, contact us at:
      </p>
      <ul>
        <li><strong>Email:</strong> mat@unth.ai</li>
        <li><strong>Company:</strong> UNTH.AI</li>
        <li><strong>Website:</strong> https://unth.ai</li>
      </ul>

      <div style={{ marginTop: 48, paddingTop: 24, borderTop: "1px solid #e5e7eb", color: "#6b7280", fontSize: 14 }}>
        <p>© 2026 UNTH.AI — Project Lighthouse. All rights reserved.</p>
      </div>
    </div>
  );
}
