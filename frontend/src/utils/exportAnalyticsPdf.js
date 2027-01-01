import { jsPDF } from "jspdf";

export const exportAnalyticsDashboardToPdf = ({
  analytics,
  dateRangeLabel = "All Time",
}) => {
  if (!analytics || analytics.totalAnalyses === 0) return;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  const ensureSpace = (needed) => {
    if (y + needed > pageHeight - margin - 24) {
      doc.addPage();
      y = margin;
    }
  };

  const drawSection = (title, rgb = [79, 70, 229]) => {
    ensureSpace(32);
    doc.setFillColor(...rgb);
    doc.rect(margin, y, 4, 14, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin + 12, y + 11);
    y += 24;
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 92, "F");
  doc.setFillColor(16, 185, 129);
  doc.rect(0, 88, pageWidth, 4, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  doc.setTextColor(255, 255, 255);
  doc.text("Resume Analytics & Performance Report", margin, 40);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Date Filter: ${dateRangeLabel}   |   Generated: ${new Date().toLocaleString()}`,
    margin,
    64
  );

  y = 114;

  // KPI Cards (4 columns)
  const gap = 10;
  const cardW = (contentWidth - gap * 3) / 4;
  const cardH = 62;
  const kpis = [
    { label: "SCANS", value: String(analytics.totalAnalyses), color: [79, 70, 229] },
    { label: "AVG ATS", value: `${analytics.avgOverallScore}%`, color: [16, 185, 129] },
    { label: "AVG MATCH", value: `${analytics.avgMatchScore}%`, color: [99, 102, 241] },
    { label: "BEST SCORE", value: `${analytics.bestOverallScore}%`, color: [37, 99, 235] },
  ];

  kpis.forEach((k, idx) => {
    const cx = margin + idx * (cardW + gap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(cx, y, cardW, cardH, 5, 5, "FD");
    doc.setFillColor(...k.color);
    doc.rect(cx, y, cardW, 3, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(k.label, cx + 10, y + 20);
    doc.setFontSize(18);
    doc.setTextColor(...k.color);
    doc.text(k.value, cx + 10, y + 46);
  });
  y += cardH + 22;

  // Activity & Improvement Summary
  drawSection("Activity, Progress & Job Tracking", [79, 70, 229]);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);

  const lines = [
    `Weekly Scans (last 7 days): ${analytics.weeklyMonthly.last7Count}   |   Monthly Scans (last 30 days): ${analytics.weeklyMonthly.last30Count}`,
    `Saved Target Jobs: ${analytics.jobTracking.savedTargetJobs}   |   Unique Roles Analyzed: ${analytics.jobTracking.uniqueRolesAnalyzed}   |   Bookmarked Roles: ${analytics.jobTracking.bookmarkedRoles}`,
  ];
  if (analytics.improvement?.hasComparison) {
    const sign = (v) => (v > 0 ? `+${v}` : String(v));
    lines.push(
      `Improvement (${analytics.improvement.firstDate} to ${analytics.improvement.latestDate}): Overall ${sign(analytics.improvement.overallDelta)} pts | ATS ${sign(analytics.improvement.atsDelta)} pts | Match ${sign(analytics.improvement.matchDelta)} pts`
    );
  }
  lines.forEach((line) => {
    ensureSpace(16);
    doc.text(line, margin, y);
    y += 15;
  });
  y += 10;

  // Top Matched Skills
  drawSection("Most Frequently Matched Skills", [16, 185, 129]);
  if (analytics.topMatchedSkills.length) {
    analytics.topMatchedSkills.forEach((s) => {
      ensureSpace(15);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.2);
      doc.setTextColor(30, 41, 59);
      doc.text(`${s.name}: ${s.count} scan${s.count === 1 ? "" : "s"}`, margin + 6, y);
      y += 14;
    });
  } else {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text("No matched skills recorded in this date range.", margin + 6, y);
    y += 14;
  }
  y += 10;

  // Top Missing Skills
  drawSection("Most Frequently Missing Skills", [244, 63, 94]);
  if (analytics.topMissingSkills.length) {
    analytics.topMissingSkills.forEach((s) => {
      ensureSpace(15);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.2);
      doc.setTextColor(30, 41, 59);
      doc.text(`${s.name}: ${s.count} role${s.count === 1 ? "" : "s"}`, margin + 6, y);
      y += 14;
    });
  } else {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text("No missing skills recorded in this date range.", margin + 6, y);
    y += 14;
  }
  y += 10;

  // Historical Analyses Table
  drawSection("Analysis History", [37, 99, 235]);
  analytics.recentAnalyses.slice(0, 20).forEach((rec) => {
    ensureSpace(22);
    const overall = Math.round(
      (Number(rec.atsCompatibilityScore) || 0) * 0.55 + (Number(rec.matchScore) || 0) * 0.45
    );
    const dateStr = new Date(rec.createdAt || Date.now()).toLocaleDateString();
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y - 9, contentWidth, 18, 3, 3, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(String(rec.jobTitle || "Target Role").slice(0, 42), margin + 8, y + 3);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(
      `${dateStr}   |   ATS: ${overall}%   |   Match: ${rec.matchScore || 0}%`,
      pageWidth - margin - 8,
      y + 3,
      { align: "right" }
    );
    y += 22;
  });

  // Page footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 30, pageWidth - margin, pageHeight - 30);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("AI Resume Analyzer - Analytics Summary (Real User Data)", margin, pageHeight - 16);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 16, {
      align: "right",
    });
  }

  doc.save(`resume-analytics-${new Date().toISOString().slice(0, 10)}.pdf`);
};
