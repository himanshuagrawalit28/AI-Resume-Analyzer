import { jsPDF } from "jspdf";

const getGradeLabel = (score) => {
  if (score >= 90) return { grade: "A+", label: "Top 5% ATS Ready", rgb: [16, 185, 129] };
  if (score >= 80) return { grade: "A", label: "Strong Candidate Match", rgb: [16, 185, 129] };
  if (score >= 70) return { grade: "B", label: "Competitive - Minor Gaps", rgb: [59, 130, 246] };
  if (score >= 60) return { grade: "C", label: "Average - Needs Keywords", rgb: [245, 158, 11] };
  return { grade: "D", label: "Requires Optimization", rgb: [244, 63, 94] };
};

export const exportAnalysisToPdf = ({
  analysis,
  resumeFileName,
  companyName,
  recommendedJobs = [],
}) => {
  if (!analysis) return;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  const atsScore = Number(analysis.atsCompatibilityScore) || 0;
  const matchScore = Number(analysis.matchScore) || 0;
  const overallScore = Math.round(atsScore * 0.55 + matchScore * 0.45);
  const gradeInfo = getGradeLabel(overallScore);
  const targetTitle = analysis.jobTitle || "Target Role";
  const modelUsed = analysis.rawAiResponse?.modelUsed || "Gemini AI";
  const analyzedDate = new Date(analysis.createdAt || Date.now()).toLocaleString();
  const atsSummary =
    analysis.rawAiResponse?.atsSummary ||
    "Resume structure, standard headers, and keyword placement evaluated for automated screening tools.";
  const matchedSkills = Array.isArray(analysis.matchedSkills) ? analysis.matchedSkills : [];
  const missingSkills = Array.isArray(analysis.missingSkills) ? analysis.missingSkills : [];
  const strengths = Array.isArray(analysis.rawAiResponse?.strengths)
    ? analysis.rawAiResponse.strengths
    : [];
  const recommendations = Array.isArray(analysis.recommendations) ? analysis.recommendations : [];

  const ensureSpace = (neededHeight) => {
    if (y + neededHeight > pageHeight - margin - 24) {
      doc.addPage();
      y = margin;
    }
  };

  const drawSectionHeading = (title, accentRgb = [79, 70, 229]) => {
    ensureSpace(34);
    doc.setFillColor(...accentRgb);
    doc.rect(margin, y, 4, 15, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin + 12, y + 12);
    y += 24;
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 108, "F");
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 104, pageWidth, 4, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text("AI Resume Analysis Report", margin, 42);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  const roleLine = companyName ? `${targetTitle}  |  ${companyName}` : targetTitle;
  doc.text(`Target Role: ${roleLine}`, margin, 64);

  const metaParts = [];
  if (resumeFileName) metaParts.push(`Resume: ${resumeFileName}`);
  metaParts.push(`Engine: ${modelUsed}`);
  metaParts.push(`Date: ${analyzedDate}`);
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(metaParts.join("   |   "), margin, 84);

  y = 130;

  // Score Summary Cards (3 columns)
  const cardGap = 12;
  const cardWidth = (contentWidth - cardGap * 2) / 3;
  const cardHeight = 76;

  const cards = [
    {
      label: "OVERALL ATS SCORE",
      value: `${overallScore}/100`,
      sub: `Grade ${gradeInfo.grade} - ${gradeInfo.label}`,
      color: gradeInfo.rgb,
    },
    {
      label: "ROLE SKILL MATCH",
      value: `${matchScore}%`,
      sub: `${matchedSkills.length} matched, ${missingSkills.length} gaps`,
      color: matchScore >= 80 ? [16, 185, 129] : matchScore >= 60 ? [245, 158, 11] : [244, 63, 94],
    },
    {
      label: "ATS PARSEABILITY",
      value: `${atsScore}%`,
      sub: "Format & keyword readiness",
      color: atsScore >= 80 ? [16, 185, 129] : atsScore >= 60 ? [245, 158, 11] : [244, 63, 94],
    },
  ];

  cards.forEach((card, idx) => {
    const cx = margin + idx * (cardWidth + cardGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(cx, y, cardWidth, cardHeight, 6, 6, "FD");

    doc.setFillColor(...card.color);
    doc.rect(cx, y, cardWidth, 3, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(card.label, cx + 12, y + 20);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(...card.color);
    doc.text(card.value, cx + 12, y + 48);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    const subLines = doc.splitTextToSize(card.sub, cardWidth - 24);
    doc.text(subLines[0] || "", cx + 12, y + 64);
  });

  y += cardHeight + 24;

  // ATS Summary
  drawSectionHeading("ATS Compatibility Summary", [79, 70, 229]);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(atsSummary, contentWidth);
  ensureSpace(summaryLines.length * 14 + 10);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 14 + 18;

  // Skills Breakdown (Matched & Missing)
  const drawSkillPills = (skills, bgRgb, borderRgb, textRgb, emptyText) => {
    if (!skills.length) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      ensureSpace(18);
      doc.text(emptyText, margin, y + 10);
      y += 22;
      return;
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    let px = margin;
    const pillHeight = 18;
    const gapX = 6;
    const gapY = 6;

    ensureSpace(pillHeight + 8);
    skills.forEach((rawSkill) => {
      const skill = String(rawSkill);
      const pw = doc.getTextWidth(skill) + 14;
      if (px + pw > pageWidth - margin) {
        px = margin;
        y += pillHeight + gapY;
        ensureSpace(pillHeight + 8);
      }
      doc.setFillColor(...bgRgb);
      doc.setDrawColor(...borderRgb);
      doc.roundedRect(px, y, pw, pillHeight, 4, 4, "FD");
      doc.setTextColor(...textRgb);
      doc.text(skill, px + 7, y + 12);
      px += pw + gapX;
    });
    y += pillHeight + 18;
  };

  drawSectionHeading(`Matched Skills (${matchedSkills.length})`, [16, 185, 129]);
  drawSkillPills(
    matchedSkills,
    [236, 253, 245],
    [167, 243, 208],
    [6, 95, 70],
    "No exact skill overlap detected with the target job description."
  );

  drawSectionHeading(`Missing Skills & Gaps (${missingSkills.length})`, [244, 63, 94]);
  drawSkillPills(
    missingSkills,
    [255, 241, 242],
    [254, 205, 211],
    [159, 18, 57],
    "Great coverage - all major required skills were detected."
  );

  // Key Strengths
  if (strengths.length > 0) {
    drawSectionHeading("Key Resume Strengths", [245, 158, 11]);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    strengths.forEach((item) => {
      const lines = doc.splitTextToSize(`[+] ${item}`, contentWidth - 10);
      ensureSpace(lines.length * 14 + 6);
      doc.text(lines, margin + 6, y);
      y += lines.length * 14 + 5;
    });
    y += 12;
  }

  // AI Improvement Suggestions
  if (recommendations.length > 0) {
    drawSectionHeading("AI Improvement Suggestions", [79, 70, 229]);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    recommendations.forEach((rec, idx) => {
      const lines = doc.splitTextToSize(`${idx + 1}. ${rec}`, contentWidth - 16);
      const boxH = lines.length * 13 + 12;
      ensureSpace(boxH + 8);
      doc.setFillColor(238, 242, 255);
      doc.setDrawColor(199, 210, 254);
      doc.roundedRect(margin, y - 9, contentWidth, boxH, 4, 4, "FD");
      doc.setTextColor(30, 41, 59);
      doc.text(lines, margin + 8, y + 3);
      y += boxH + 6;
    });
    y += 8;
  }

  // Recommended Jobs
  if (recommendedJobs.length > 0) {
    drawSectionHeading("Recommended Jobs for Your Resume", [37, 99, 235]);
    recommendedJobs.forEach((job) => {
      const boxH = 44;
      ensureSpace(boxH + 8);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y - 4, contentWidth, boxH, 5, 5, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`${job.title} (${job.matchPct}% match)`, margin + 10, y + 12);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      const meta = `${job.company}  |  ${job.type}  |  ${job.location}  |  ${job.stipend}`;
      doc.text(meta, margin + 10, y + 26);

      if (job.matchedTags?.length) {
        doc.setFontSize(7.5);
        doc.setTextColor(5, 150, 105);
        const skillLine = doc.splitTextToSize(
          `Matched Skills: ${job.matchedTags.join(", ")}`,
          contentWidth - 20
        );
        doc.text(skillLine[0] || "", margin + 10, y + 36);
      }

      y += boxH + 8;
    });
  }

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 32, pageWidth - margin, pageHeight - 32);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("Generated by AI Resume Analyzer", margin, pageHeight - 18);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 18, {
      align: "right",
    });
  }

  const safeSlug = targetTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  doc.save(`ai-resume-report-${safeSlug || "analysis"}.pdf`);
};

