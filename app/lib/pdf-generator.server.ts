import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { AuditResult, SimGymResult, UcpGap } from "./types";

const C = {
  bg: "#1a1a2e",
  accent: "#0ea5e9",
  success: "#22c55e",
  warning: "#f59e0b",
  danger: "#ef4444",
  muted: "#6b7280",
  light: "#f3f4f6",
  white: "#ffffff",
  border: "#e5e7eb",
};

function scoreColor(s: number) {
  return s >= 70 ? C.success : s >= 40 ? C.warning : C.danger;
}

function sevColor(s: UcpGap["severity"]) {
  return s === "critical" ? C.danger : s === "high" ? C.warning : s === "medium" ? "#8b5cf6" : C.muted;
}

const styles = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 10, color: C.bg, padding: 40 },
  cover: { fontFamily: "Helvetica", backgroundColor: C.bg, padding: 60 },
  h2: { fontSize: 16, fontFamily: "Helvetica-Bold", marginBottom: 8, marginTop: 24 },
  h3: { fontSize: 12, fontFamily: "Helvetica-Bold", marginBottom: 6 },
  body: { fontSize: 10, lineHeight: 1.5, color: "#374151" },
  muted: { fontSize: 9, color: C.muted },
  row: { flexDirection: "row", gap: 8 },
  divider: { borderBottom: `1pt solid ${C.border}`, marginVertical: 12 },
  card: { backgroundColor: C.light, borderRadius: 6, padding: 12, marginBottom: 8 },
  code: { backgroundColor: "#1e293b", color: "#e2e8f0", padding: 10, borderRadius: 4, fontSize: 8, fontFamily: "Courier", marginBottom: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, fontSize: 9, fontFamily: "Helvetica-Bold", color: C.white },
  section: { marginBottom: 8 },
});

/* ── Cover Page (stays as its own page — it's the dark-themed intro) ── */
function Cover({ audit }: { audit: AuditResult }) {
  return React.createElement(Page, { size: "A4", style: styles.cover },
    React.createElement(View, null,
      React.createElement(Text, { style: { color: C.accent, fontSize: 11, marginBottom: 8, fontFamily: "Helvetica-Bold" } }, "PROJECT LIGHTHOUSE"),
      React.createElement(Text, { style: { color: C.white, fontSize: 28, fontFamily: "Helvetica-Bold", marginBottom: 4 } }, "AI Readability Audit"),
      React.createElement(Text, { style: { color: "#94a3b8", fontSize: 14, marginBottom: 40 } }, "UCP 2026-01-11 Compliance Report"),
      React.createElement(View, { style: { backgroundColor: "#1e293b", borderRadius: 12, padding: 24, marginBottom: 32 } },
        React.createElement(Text, { style: { color: "#94a3b8", fontSize: 9, marginBottom: 4 } }, "PRODUCT"),
        React.createElement(Text, { style: { color: C.white, fontSize: 18, fontFamily: "Helvetica-Bold", marginBottom: 12 } }, audit.productTitle),
        React.createElement(View, { style: styles.row },
          React.createElement(View, { style: { flex: 1 } },
            React.createElement(Text, { style: { color: "#94a3b8", fontSize: 9, marginBottom: 2 } }, "STORE"),
            React.createElement(Text, { style: { color: C.white, fontSize: 11 } }, audit.shopDomain)
          ),
          React.createElement(View, { style: { flex: 1 } },
            React.createElement(Text, { style: { color: "#94a3b8", fontSize: 9, marginBottom: 2 } }, "DATE"),
            React.createElement(Text, { style: { color: C.white, fontSize: 11 } }, new Date(audit.analyzedAt).toLocaleDateString())
          )
        )
      ),
      React.createElement(View, { style: { alignItems: "center", marginBottom: 32 } },
        React.createElement(View, { style: { width: 120, height: 120, borderRadius: 60, backgroundColor: scoreColor(audit.score), alignItems: "center", justifyContent: "center" } },
          React.createElement(Text, { style: { color: C.white, fontSize: 40, fontFamily: "Helvetica-Bold" } }, String(audit.score)),
          React.createElement(Text, { style: { color: C.white, fontSize: 11 } }, "/100")
        ),
        React.createElement(Text, { style: { color: "#94a3b8", fontSize: 12, marginTop: 12 } }, "AI Visibility Score")
      ),
      audit.isMock && React.createElement(Text, { style: { color: C.warning, fontSize: 9, marginTop: 16, textAlign: "center" } },
        "Generated with mock data. Add GEMINI_API_KEY for live analysis."
      )
    )
  );
}

/* ── All content sections as Views (not Pages) — they flow continuously ── */

function BreakdownSection({ audit }: { audit: AuditResult }) {
  const cats = [
    ["Structured Data", audit.scoreBreakdown.structuredData],
    ["Product Identifiers", audit.scoreBreakdown.productIdentifiers],
    ["AI Semantics", audit.scoreBreakdown.aiSemantics],
    ["Shipping", audit.scoreBreakdown.shipping],
    ["Returns", audit.scoreBreakdown.returns],
    ["UCP Infrastructure", audit.scoreBreakdown.ucpInfrastructure],
  ] as Array<[string, { score: number; max: number }]>;

  return React.createElement(View, { style: styles.section },
    React.createElement(Text, { style: styles.h2 }, "Score Breakdown"),
    React.createElement(View, { style: styles.divider }),
    audit.geminiAnalysis && React.createElement(View, { style: { ...styles.card, borderLeft: `3pt solid ${C.accent}`, marginBottom: 16 } },
      React.createElement(Text, { style: { ...styles.h3, color: C.accent } }, "Gemini Analysis"),
      React.createElement(Text, { style: styles.body }, audit.geminiAnalysis)
    ),
    ...cats.map(([label, cat]) => {
      const pct = cat.max > 0 ? Math.round((cat.score / cat.max) * 100) : 0;
      return React.createElement(View, { key: label, style: { marginBottom: 10 } },
        React.createElement(View, { style: styles.row },
          React.createElement(Text, { style: { flex: 1, fontFamily: "Helvetica-Bold", fontSize: 11 } }, label),
          React.createElement(Text, { style: { fontFamily: "Helvetica-Bold", fontSize: 11, color: scoreColor(pct) } }, `${cat.score}/${cat.max}`)
        ),
        React.createElement(View, { style: { height: 8, backgroundColor: C.light, borderRadius: 4, marginTop: 4 } },
          React.createElement(View, { style: { height: 8, width: `${pct}%`, backgroundColor: scoreColor(pct), borderRadius: 4 } })
        )
      );
    })
  );
}

function GapsSection({ gaps }: { gaps: UcpGap[] }) {
  const sorted = [...gaps].sort((a, b) => b.pointsLost - a.pointsLost);
  return React.createElement(View, { style: styles.section },
    React.createElement(Text, { style: styles.h2 }, `Compliance Gaps (${gaps.length} found)`),
    React.createElement(View, { style: styles.divider }),
    ...sorted.map((gap, i) =>
      React.createElement(View, { key: i, style: { ...styles.card, borderLeft: `3pt solid ${sevColor(gap.severity)}` }, wrap: false },
        React.createElement(View, { style: styles.row },
          React.createElement(Text, { style: { flex: 1, ...styles.h3 } }, gap.field),
          React.createElement(View, { style: { ...styles.badge, backgroundColor: sevColor(gap.severity) } },
            React.createElement(Text, null, gap.severity.toUpperCase())
          ),
          React.createElement(Text, { style: { marginLeft: 8, fontFamily: "Helvetica-Bold", color: C.danger } }, `-${gap.pointsLost}pts`)
        ),
        React.createElement(Text, { style: { ...styles.muted, marginBottom: 4 } }, gap.category),
        React.createElement(Text, { style: styles.body }, gap.description),
        React.createElement(Text, { style: { ...styles.body, color: C.accent, marginTop: 4 } }, `Fix: ${gap.suggestedValue}`)
      )
    )
  );
}

function MutationsSection({ mutations }: { mutations: string[] }) {
  if (mutations.length === 0) return null;
  return React.createElement(View, { style: styles.section },
    React.createElement(Text, { style: styles.h2 }, "Top GraphQL Fixes"),
    React.createElement(Text, { style: { ...styles.muted, marginBottom: 8 } }, "Run in Shopify Admin or use the Apply Fix button in the app"),
    React.createElement(View, { style: styles.divider }),
    ...mutations.map((m, i) =>
      React.createElement(View, { key: i, style: { marginBottom: 12 }, wrap: false },
        React.createElement(Text, { style: styles.h3 }, `Fix #${i + 1}`),
        React.createElement(View, { style: styles.code },
          React.createElement(Text, null, m.trim())
        )
      )
    )
  );
}

function SimGymSection({ simgym }: { simgym: SimGymResult }) {
  return React.createElement(View, { style: styles.section },
    React.createElement(Text, { style: styles.h2 }, "AI Agent Readiness — Purchase Scenarios"),
    React.createElement(Text, { style: { ...styles.body, marginBottom: 12 } }, `Overall Readiness: ${simgym.overallReadiness}/100`),
    React.createElement(View, { style: styles.divider }),
    ...simgym.personas.map((p, i) => {
      const dc = p.decision === "READY" ? C.success : p.decision === "PARTIAL" ? C.warning : C.danger;
      return React.createElement(View, { key: i, style: { ...styles.card, marginBottom: 10 }, wrap: false },
        React.createElement(View, { style: styles.row },
          React.createElement(Text, { style: { flex: 1, ...styles.h3 } }, p.persona),
          React.createElement(View, { style: { ...styles.badge, backgroundColor: dc } },
            React.createElement(Text, null, p.decision)
          ),
          React.createElement(Text, { style: { marginLeft: 8, color: C.muted, fontSize: 9 } }, `${Math.round(p.confidence * 100)}%`)
        ),
        React.createElement(Text, { style: { ...styles.muted, marginBottom: 6 } }, `"${p.query}"`),
        React.createElement(Text, { style: styles.body }, p.reason),
        p.missingFields.length > 0 && React.createElement(Text, { style: { ...styles.muted, marginTop: 4 } },
          `Missing: ${p.missingFields.join(", ")}`)
      );
    })
  );
}

export async function generateAuditPDF(
  audit: AuditResult,
  simgym?: SimGymResult
): Promise<Buffer> {
  const doc = React.createElement(
    Document,
    { title: `Project Lighthouse — ${audit.productTitle}` },
    // Page 1: Dark cover (standalone)
    React.createElement(Cover, { audit }),
    // Page 2+: All content flows continuously with automatic page breaks
    React.createElement(Page, { size: "A4", style: styles.page, wrap: true },
      React.createElement(BreakdownSection, { audit }),
      React.createElement(GapsSection, { gaps: audit.gaps }),
      React.createElement(MutationsSection, { mutations: audit.topMutations }),
      ...(simgym ? [React.createElement(SimGymSection, { simgym })] : [])
    )
  );

  return Buffer.from(await renderToBuffer(doc));
}
