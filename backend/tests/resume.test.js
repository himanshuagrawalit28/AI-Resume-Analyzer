import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app.js";
import { generateToken } from "../src/utils/jwt.js";
import {
  extractSkillsFromText,
  extractContactInfo,
  parsePdfBuffer,
} from "../src/services/resumeParser.service.js";

const MINIMAL_PDF_STRING = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length 145 >>
stream
BT
/F1 18 Tf
50 700 Td
(Jane Candidate - jane.candidate@example.com - 555-123-4567) Tj
0 -30 Td
(Skills: React, Node.js, TypeScript, Python, MongoDB, Docker, AWS) Tj
ET
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000224 00000 n 
0000000420 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
489
%%EOF`;

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://localhost:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => {
    server.close(resolve);
  });
});

test("Resume Text Extraction & Skills Parsing Service", async (t) => {
  await t.test("extractSkillsFromText detects common technical skills", () => {
    const sampleText = "Expert in React, Node.js, Python, Docker, MongoDB, and AWS architectures.";
    const skills = extractSkillsFromText(sampleText);
    
    assert.ok(skills.includes("React"));
    assert.ok(skills.includes("Node"));
    assert.ok(skills.includes("Python"));
    assert.ok(skills.includes("Docker"));
    assert.ok(skills.includes("MongoDB"));
    assert.ok(skills.includes("AWS"));
  });

  await t.test("extractSkillsFromText handles empty or null input gracefully", () => {
    assert.deepEqual(extractSkillsFromText(""), []);
    assert.deepEqual(extractSkillsFromText(null), []);
  });

  await t.test("extractContactInfo extracts valid email and phone number", () => {
    const text = "Contact me at candidate@domain.com or call 555-234-5678 for interviews.";
    const contact = extractContactInfo(text);

    assert.equal(contact.email, "candidate@domain.com");
    assert.equal(contact.phone, "555-234-5678");
  });

  await t.test("parsePdfBuffer extracts text, metadata and detected skills from PDF", async () => {
    const buffer = Buffer.from(MINIMAL_PDF_STRING);
    const parsed = await parsePdfBuffer(buffer);

    assert.ok(parsed.text.includes("Jane Candidate"));
    assert.ok(parsed.wordCount > 5);
    assert.equal(parsed.pageCount, 1);
    assert.ok(parsed.skills.includes("React"));
    assert.ok(parsed.skills.includes("TypeScript"));
    assert.equal(parsed.contact.email, "jane.candidate@example.com");
  });
});

test("Resume Upload API Endpoints", async (t) => {
  const authToken = generateToken({
    id: "660000000000000000000002",
    email: "applicant@example.com",
    role: "user",
  });

  await t.test("POST /api/resumes/upload fails when unauthenticated (401)", async () => {
    const res = await fetch(`${baseUrl}/api/resumes/upload`, {
      method: "POST",
    });
    assert.equal(res.status, 401);
  });

  await t.test("POST /api/resumes/upload fails when no file is attached (400)", async () => {
    const formData = new FormData();
    const res = await fetch(`${baseUrl}/api/resumes/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: formData,
    });

    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(json.message.includes("No resume file uploaded"));
  });

  await t.test("POST /api/resumes/upload uploads, parses PDF, and returns parsed resume", async () => {
    const formData = new FormData();
    const pdfBlob = new Blob([MINIMAL_PDF_STRING], { type: "application/pdf" });
    formData.append("resume", pdfBlob, "sample_resume.pdf");

    const res = await fetch(`${baseUrl}/api/resumes/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: formData,
    });

    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.ok(json.resume);
    assert.equal(json.resume.fileName, "sample_resume.pdf");
    assert.ok(json.resume.extractedText.includes("Jane Candidate"));
    assert.ok(json.resume.skills.includes("React"));
    assert.ok(json.meta.detectedSkillsCount > 0);
  });

  await t.test("GET /api/resumes lists user resumes", async () => {
    const res = await fetch(`${baseUrl}/api/resumes`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.ok(Array.isArray(json.resumes));
  });
});

