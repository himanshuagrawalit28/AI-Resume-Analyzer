import { jsPDF } from "jspdf";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  BorderStyle,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
} from "docx";

const SECTION_LABELS = {
  summary: "SUMMARY",
  experience: "EXPERIENCE",
  education: "EDUCATION",
  skills: "TECHNICAL SKILLS",
  projects: "PROJECTS",
  certifications: "CERTIFICATIONS",
};

const sanitizeSlug = (name) =>
  String(name || "resume")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "resume";

const buildContactLine = (personal = {}) =>
  [
    personal.location,
    personal.phone,
    personal.email,
    personal.linkedin,
    personal.github,
    personal.portfolio,
  ]
    .filter((v) => v && String(v).trim())
    .join("  |  ");

const cleanBulletLines = (list) =>
  (Array.isArray(list) ? list : [])
    .map((line) => String(line || "").trim())
    .filter(Boolean);

/**
 * Generate ATS-friendly Markdown version of the resume.
 */
export const generateResumeMarkdown = (data, template) => {
  const { personal, skills, experience, education, projects, certifications } = data;
  const order = template?.sectionOrder || [
    "summary",
    "experience",
    "education",
    "skills",
    "projects",
    "certifications",
  ];

  const blocks = [];
  blocks.push(`# ${personal.fullName || "YOUR NAME"}`);
  if (personal.headline) blocks.push(`**${personal.headline}**`);
  const contact = buildContactLine(personal);
  if (contact) blocks.push(contact);

  order.forEach((sec) => {
    if (sec === "summary" && personal.summary?.trim()) {
      blocks.push(`\n## SUMMARY\n${personal.summary.trim()}`);
    }
    if (sec === "skills" && skills?.length) {
      blocks.push(`\n## TECHNICAL SKILLS\n${skills.join(", ")}`);
    }
    if (sec === "experience" && experience?.length) {
      const items = experience
        .map((exp) => {
          const head = `**${exp.role || "Role"}** | ${exp.company || "Company"}${
            exp.location ? ` | ${exp.location}` : ""
          }${exp.startDate || exp.endDate ? ` (${exp.startDate || ""}${exp.endDate ? ` - ${exp.endDate}` : ""})` : ""}`;
          const bullets = cleanBulletLines(exp.highlights)
            .map((b) => `- ${b}`)
            .join("\n");
          return bullets ? `${head}\n${bullets}` : head;
        })
        .join("\n\n");
      blocks.push(`\n## EXPERIENCE\n${items}`);
    }
    if (sec === "projects" && projects?.length) {
      const items = projects
        .map((p) => {
          const head = `**${p.title || "Project"}**${p.techStack ? ` (${p.techStack})` : ""}${
            p.link ? ` | ${p.link}` : ""
          }`;
          const bullets = cleanBulletLines(p.highlights)
            .map((b) => `- ${b}`)
            .join("\n");
          return bullets ? `${head}\n${bullets}` : head;
        })
        .join("\n\n");
      blocks.push(`\n## PROJECTS\n${items}`);
    }
    if (sec === "education" && education?.length) {
      const items = education
        .map(
          (e) =>
            `**${e.degree || "Degree"}${e.fieldOfStudy ? ` in ${e.fieldOfStudy}` : ""}** | ${
              e.institution || "Institution"
            }${e.year ? ` (${e.year})` : ""}${e.score ? ` — ${e.score}` : ""}`
        )
        .join("\n");
      blocks.push(`\n## EDUCATION\n${items}`);
    }
    if (sec === "certifications" && certifications?.length) {
      const items = certifications
        .map(
          (c) =>
            `- **${c.name || "Certification"}**${c.issuer ? ` — ${c.issuer}` : ""}${
              c.year ? ` (${c.year})` : ""
            }${c.link ? ` | ${c.link}` : ""}`
        )
        .join("\n");
      blocks.push(`\n## CERTIFICATIONS\n${items}`);
    }
  });

  return blocks.join("\n");
};

/**
 * Create a selectable, text-based (ATS-friendly) PDF document via jsPDF.
 * Supports both 1-column and 2-column layouts.
 */
export const buildResumePdfDoc = (data, template, layout = "one-column") => {
  const { personal, skills, experience, education, projects, certifications } = data;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;
  const accent = template?.accentRgb || [30, 41, 59];
  const baseFont = template?.fontStyle === "serif" ? "times" : "helvetica";

  const ensurePage = (yRef, needed) => {
    if (yRef.val + needed > pageHeight - margin) {
      doc.addPage();
      yRef.val = margin;
    }
  };

  // Header
  let headerY = margin;
  const centered = Boolean(template?.centeredHeader);
  const nameX = centered ? pageWidth / 2 : margin;

  doc.setFont(baseFont, "bold");
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text(personal.fullName || "YOUR NAME", nameX, headerY + 14, centered ? { align: "center" } : undefined);
  headerY += 26;

  if (personal.headline) {
    doc.setFont(baseFont, "normal");
    doc.setFontSize(11);
    doc.setTextColor(...accent);
    doc.text(personal.headline, nameX, headerY + 4, centered ? { align: "center" } : undefined);
    headerY += 16;
  }

  const contactLine = buildContactLine(personal);
  if (contactLine) {
    doc.setFont(baseFont, "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    const wrapped = doc.splitTextToSize(contactLine, contentWidth);
    doc.text(wrapped, nameX, headerY + 3, centered ? { align: "center" } : undefined);
    headerY += wrapped.length * 11 + 4;
  }

  // Divider bar below header
  doc.setDrawColor(...accent);
  doc.setLineWidth(template?.id === "minimal" ? 1 : 2);
  doc.line(margin, headerY + 2, pageWidth - margin, headerY + 2);
  headerY += 18;

  const renderSection = (secKey, x, width, yRef) => {
    const drawHeading = (label) => {
      ensurePage(yRef, 26);
      doc.setFont(baseFont, "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(...accent);
      doc.text(label, x, yRef.val + 10);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.7);
      doc.line(x, yRef.val + 14, x + width, yRef.val + 14);
      yRef.val += 24;
    };

    if (secKey === "summary" && personal.summary?.trim()) {
      drawHeading(SECTION_LABELS.summary);
      doc.setFont(baseFont, "normal");
      doc.setFontSize(9.2);
      doc.setTextColor(30, 41, 59);
      const lines = doc.splitTextToSize(personal.summary.trim(), width);
      ensurePage(yRef, lines.length * 12 + 8);
      doc.text(lines, x, yRef.val);
      yRef.val += lines.length * 12 + 10;
    }

    if (secKey === "skills" && skills?.length) {
      drawHeading(SECTION_LABELS.skills);
      doc.setFont(baseFont, "normal");
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      const text = layout === "two-column" ? skills.map((s) => `• ${s}`).join("\n") : skills.join("  •  ");
      const lines = doc.splitTextToSize(text, width);
      ensurePage(yRef, lines.length * 12 + 8);
      doc.text(lines, x, yRef.val);
      yRef.val += lines.length * 12 + 10;
    }

    if (secKey === "experience" && experience?.length) {
      drawHeading(SECTION_LABELS.experience);
      experience.forEach((exp) => {
        ensurePage(yRef, 36);
        doc.setFont(baseFont, "bold");
        doc.setFontSize(9.8);
        doc.setTextColor(15, 23, 42);
        const dateRange = [exp.startDate, exp.endDate].filter(Boolean).join(" – ");
        doc.text(exp.role || "Role", x, yRef.val);
        if (dateRange && width > 240) {
          doc.setFont(baseFont, "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text(dateRange, x + width, yRef.val, { align: "right" });
        }
        yRef.val += 12;

        const sub = [exp.company, exp.location, width <= 240 ? dateRange : ""].filter(Boolean).join("  |  ");
        if (sub) {
          doc.setFont(baseFont, "italic");
          doc.setFontSize(8.8);
          doc.setTextColor(71, 85, 105);
          const subLines = doc.splitTextToSize(sub, width);
          doc.text(subLines, x, yRef.val);
          yRef.val += subLines.length * 11 + 2;
        }

        doc.setFont(baseFont, "normal");
        doc.setFontSize(8.9);
        doc.setTextColor(30, 41, 59);
        cleanBulletLines(exp.highlights).forEach((b) => {
          const lines = doc.splitTextToSize(`• ${b}`, width - 8);
          ensurePage(yRef, lines.length * 11.5 + 3);
          doc.text(lines, x + 6, yRef.val);
          yRef.val += lines.length * 11.5 + 2;
        });
        yRef.val += 7;
      });
    }

    if (secKey === "projects" && projects?.length) {
      drawHeading(SECTION_LABELS.projects);
      projects.forEach((proj) => {
        ensurePage(yRef, 32);
        doc.setFont(baseFont, "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text(proj.title || "Project", x, yRef.val);
        yRef.val += 11.5;

        const meta = [proj.techStack, proj.link].filter(Boolean).join("  |  ");
        if (meta) {
          doc.setFont(baseFont, "italic");
          doc.setFontSize(8.4);
          doc.setTextColor(...accent);
          const mLines = doc.splitTextToSize(meta, width);
          doc.text(mLines, x, yRef.val);
          yRef.val += mLines.length * 10.5 + 2;
        }

        doc.setFont(baseFont, "normal");
        doc.setFontSize(8.9);
        doc.setTextColor(30, 41, 59);
        cleanBulletLines(proj.highlights).forEach((b) => {
          const lines = doc.splitTextToSize(`• ${b}`, width - 8);
          ensurePage(yRef, lines.length * 11.5 + 3);
          doc.text(lines, x + 6, yRef.val);
          yRef.val += lines.length * 11.5 + 2;
        });
        yRef.val += 7;
      });
    }

    if (secKey === "education" && education?.length) {
      drawHeading(SECTION_LABELS.education);
      education.forEach((edu) => {
        ensurePage(yRef, 28);
        doc.setFont(baseFont, "bold");
        doc.setFontSize(9.4);
        doc.setTextColor(15, 23, 42);
        const deg = [edu.degree, edu.fieldOfStudy].filter(Boolean).join(" in ");
        const degLines = doc.splitTextToSize(deg || "Degree", width);
        doc.text(degLines, x, yRef.val);
        yRef.val += degLines.length * 11.5;

        doc.setFont(baseFont, "normal");
        doc.setFontSize(8.6);
        doc.setTextColor(71, 85, 105);
        const inst = [edu.institution, edu.year, edu.score].filter(Boolean).join("  |  ");
        if (inst) {
          const iLines = doc.splitTextToSize(inst, width);
          doc.text(iLines, x, yRef.val);
          yRef.val += iLines.length * 11 + 4;
        }
      });
      yRef.val += 4;
    }

    if (secKey === "certifications" && certifications?.length) {
      drawHeading(SECTION_LABELS.certifications);
      certifications.forEach((cert) => {
        ensurePage(yRef, 20);
        doc.setFont(baseFont, "normal");
        doc.setFontSize(8.9);
        doc.setTextColor(30, 41, 59);
        const line = [cert.name, cert.issuer, cert.year].filter(Boolean).join(" — ");
        const cLines = doc.splitTextToSize(`• ${line}`, width);
        doc.text(cLines, x, yRef.val);
        yRef.val += cLines.length * 11.5 + 3;
      });
      yRef.val += 6;
    }
  };

  if (layout === "two-column") {
    const gap = 22;
    const leftWidth = Math.round(contentWidth * 0.34);
    const rightWidth = contentWidth - leftWidth - gap;
    const leftX = margin;
    const rightX = margin + leftWidth + gap;

    const leftY = { val: headerY };
    const rightY = { val: headerY };

    ["skills", "education", "certifications"].forEach((k) =>
      renderSection(k, leftX, leftWidth, leftY)
    );
    ["summary", "experience", "projects"].forEach((k) =>
      renderSection(k, rightX, rightWidth, rightY)
    );
  } else {
    const yRef = { val: headerY };
    const order = template?.sectionOrder || [
      "summary",
      "experience",
      "education",
      "skills",
      "projects",
      "certifications",
    ];
    order.forEach((k) => renderSection(k, margin, contentWidth, yRef));
  }

  return doc;
};

export const exportResumeToPdf = (data, template, layout = "one-column") => {
  const doc = buildResumePdfDoc(data, template, layout);
  const fileName = `${sanitizeSlug(data?.personal?.fullName)}-${template?.id || "resume"}.pdf`;
  doc.save(fileName);
  return fileName;
};

/**
 * Build a genuine Microsoft Word (.docx) Document via `docx`.
 * Supports both 1-column and 2-column layouts.
 */
export const buildResumeDocxDocument = (data, template, layout = "one-column") => {
  const { personal, skills, experience, education, projects, certifications } = data;
  const accentHex = (template?.accentHex || "#1e293b").replace("#", "");
  const font = template?.fontStyle === "serif" ? "Georgia" : "Calibri";
  const centered = Boolean(template?.centeredHeader);

  const makeHeading = (label) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 200, after: 80 },
      border: {
        bottom: {
          color: accentHex,
          space: 2,
          style: BorderStyle.SINGLE,
          size: 8,
        },
      },
      children: [
        new TextRun({
          text: label,
          bold: true,
          color: accentHex,
          size: 20,
          font,
        }),
      ],
    });

  const buildSectionParagraphs = (secKey) => {
    const out = [];

    if (secKey === "summary" && personal.summary?.trim()) {
      out.push(makeHeading(SECTION_LABELS.summary));
      out.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [new TextRun({ text: personal.summary.trim(), size: 20, font, color: "1E293B" })],
        })
      );
    }

    if (secKey === "skills" && skills?.length) {
      out.push(makeHeading(SECTION_LABELS.skills));
      out.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new TextRun({
              text: skills.join(layout === "two-column" ? " • " : "  •  "),
              size: 19,
              font,
              color: "1E293B",
            }),
          ],
        })
      );
    }

    if (secKey === "experience" && experience?.length) {
      out.push(makeHeading(SECTION_LABELS.experience));
      experience.forEach((exp) => {
        const dates = [exp.startDate, exp.endDate].filter(Boolean).join(" – ");
        out.push(
          new Paragraph({
            spacing: { before: 80, after: 20 },
            children: [
              new TextRun({ text: exp.role || "Role", bold: true, size: 21, font, color: "0F172A" }),
              ...(dates
                ? [new TextRun({ text: `   (${dates})`, size: 18, font, color: "64748B" })]
                : []),
            ],
          })
        );
        const sub = [exp.company, exp.location].filter(Boolean).join(" | ");
        if (sub) {
          out.push(
            new Paragraph({
              spacing: { after: 40 },
              children: [new TextRun({ text: sub, italics: true, size: 19, font, color: "475569" })],
            })
          );
        }
        cleanBulletLines(exp.highlights).forEach((b) => {
          out.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 30 },
              children: [new TextRun({ text: b, size: 19, font, color: "1E293B" })],
            })
          );
        });
      });
    }

    if (secKey === "projects" && projects?.length) {
      out.push(makeHeading(SECTION_LABELS.projects));
      projects.forEach((proj) => {
        out.push(
          new Paragraph({
            spacing: { before: 80, after: 20 },
            children: [new TextRun({ text: proj.title || "Project", bold: true, size: 20, font, color: "0F172A" })],
          })
        );
        const meta = [proj.techStack, proj.link].filter(Boolean).join(" | ");
        if (meta) {
          out.push(
            new Paragraph({
              spacing: { after: 40 },
              children: [new TextRun({ text: meta, italics: true, size: 18, font, color: accentHex })],
            })
          );
        }
        cleanBulletLines(proj.highlights).forEach((b) => {
          out.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 30 },
              children: [new TextRun({ text: b, size: 19, font, color: "1E293B" })],
            })
          );
        });
      });
    }

    if (secKey === "education" && education?.length) {
      out.push(makeHeading(SECTION_LABELS.education));
      education.forEach((edu) => {
        const deg = [edu.degree, edu.fieldOfStudy].filter(Boolean).join(" in ");
        out.push(
          new Paragraph({
            spacing: { before: 60, after: 20 },
            children: [new TextRun({ text: deg || "Degree", bold: true, size: 20, font, color: "0F172A" })],
          })
        );
        const meta = [edu.institution, edu.year, edu.score].filter(Boolean).join(" | ");
        if (meta) {
          out.push(
            new Paragraph({
              spacing: { after: 60 },
              children: [new TextRun({ text: meta, size: 19, font, color: "475569" })],
            })
          );
        }
      });
    }

    if (secKey === "certifications" && certifications?.length) {
      out.push(makeHeading(SECTION_LABELS.certifications));
      certifications.forEach((cert) => {
        const text = [cert.name, cert.issuer, cert.year].filter(Boolean).join(" — ");
        out.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 30 },
            children: [new TextRun({ text, size: 19, font, color: "1E293B" })],
          })
        );
      });
    }

    return out;
  };

  const headerParagraphs = [
    new Paragraph({
      alignment: centered ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: personal.fullName || "YOUR NAME",
          bold: true,
          size: 36,
          font,
          color: "0F172A",
        }),
      ],
    }),
    ...(personal.headline
      ? [
          new Paragraph({
            alignment: centered ? AlignmentType.CENTER : AlignmentType.LEFT,
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: personal.headline,
                size: 22,
                font,
                color: accentHex,
              }),
            ],
          }),
        ]
      : []),
    new Paragraph({
      alignment: centered ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { after: 140 },
      border: {
        bottom: {
          color: accentHex,
          space: 6,
          style: BorderStyle.SINGLE,
          size: 16,
        },
      },
      children: [
        new TextRun({
          text: buildContactLine(personal),
          size: 17,
          font,
          color: "475569",
        }),
      ],
    }),
  ];

  let bodyChildren = [];
  if (layout === "two-column") {
    const noBorder = {
      top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
    };

    const leftContent = ["skills", "education", "certifications"].flatMap(buildSectionParagraphs);
    const rightContent = ["summary", "experience", "projects"].flatMap(buildSectionParagraphs);

    bodyChildren = [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: noBorder,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 34, type: WidthType.PERCENTAGE },
                margins: { right: 200 },
                children: leftContent.length ? leftContent : [new Paragraph("")],
              }),
              new TableCell({
                width: { size: 66, type: WidthType.PERCENTAGE },
                margins: { left: 200 },
                children: rightContent.length ? rightContent : [new Paragraph("")],
              }),
            ],
          }),
        ],
      }),
    ];
  } else {
    const order = template?.sectionOrder || [
      "summary",
      "experience",
      "education",
      "skills",
      "projects",
      "certifications",
    ];
    bodyChildren = order.flatMap(buildSectionParagraphs);
  }

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, right: 720, bottom: 720, left: 720 },
          },
        },
        children: [...headerParagraphs, ...bodyChildren],
      },
    ],
  });
};

export const exportResumeToDocx = async (data, template, layout = "one-column") => {
  const doc = buildResumeDocxDocument(data, template, layout);
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const fileName = `${sanitizeSlug(data?.personal?.fullName)}-${template?.id || "resume"}.docx`;
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return fileName;
};
