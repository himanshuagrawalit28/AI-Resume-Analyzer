import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app.js";
import { generateToken } from "../src/utils/jwt.js";
import { calculateAlgorithmicMatch } from "../src/services/gemini.service.js";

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

test("Gemini / Algorithmic ATS Analysis Engine", async (t) => {
  const resumeText =
    "Experienced Software Engineer skilled in React, Node.js, JavaScript, MongoDB, and Git. Built web applications with high test coverage.";
  const jobDescription =
    "Looking for a Full Stack Developer with React, Node.js, TypeScript, Docker, and AWS experience.";

  await t.test("calculateAlgorithmicMatch returns complete ATS metrics", () => {
    const result = calculateAlgorithmicMatch(resumeText, jobDescription);

    assert.ok(typeof result.matchScore === "number");
    assert.ok(result.matchScore >= 0 && result.matchScore <= 100);
    assert.ok(typeof result.atsCompatibilityScore === "number");
    assert.ok(result.atsCompatibilityScore >= 0 && result.atsCompatibilityScore <= 100);
    assert.ok(Array.isArray(result.matchedSkills));
    assert.ok(result.matchedSkills.includes("React"));
    assert.ok(result.matchedSkills.includes("Node"));
    assert.ok(Array.isArray(result.missingSkills));
    assert.ok(result.missingSkills.includes("Docker") || result.missingSkills.includes("AWS") || result.missingSkills.includes("TypeScript"));
    assert.ok(Array.isArray(result.recommendations));
    assert.ok(result.recommendations.length > 0);
  });
});

test("AI Analysis API Endpoints", async (t) => {
  const authToken = generateToken({
    id: "660000000000000000000020",
    email: "analyst@example.com",
    role: "user",
  });

  let createdAnalysisId;

  await t.test("POST /api/analysis/match fails when unauthenticated (401)", async () => {
    const res = await fetch(`${baseUrl}/api/analysis/match`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resumeText: "sample", jobDescription: "sample" }),
    });

    assert.equal(res.status, 401);
  });

  await t.test("POST /api/analysis/match fails when missing resume or job (400)", async () => {
    const res = await fetch(`${baseUrl}/api/analysis/match`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ resumeText: "Only resume text provided" }),
    });

    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(json.message.includes("Both resume text and job description are required"));
  });

  await t.test("POST /api/analysis/match executes analysis and returns scores & recommendations", async () => {
    const res = await fetch(`${baseUrl}/api/analysis/match`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        resumeText: "Software Engineer with React, Node.js, Express, MongoDB, and Git proficiency.",
        jobDescription: "Seeking Full Stack Developer proficient in React, Node.js, TypeScript, and Docker.",
        jobTitle: "Full Stack Developer",
      }),
    });

    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.ok(json.analysis);
    assert.ok(typeof json.analysis.matchScore === "number");
    assert.ok(typeof json.analysis.atsCompatibilityScore === "number");
    assert.ok(Array.isArray(json.analysis.matchedSkills));
    assert.ok(Array.isArray(json.analysis.missingSkills));
    assert.ok(Array.isArray(json.analysis.recommendations));

    createdAnalysisId = json.analysis._id;
  });

  await t.test("GET /api/analysis retrieves user's analysis history", async () => {
    const res = await fetch(`${baseUrl}/api/analysis`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.ok(Array.isArray(json.analyses));
    assert.ok(json.analyses.length >= 1);
  });

  await t.test("GET /api/analysis/stats computes aggregated metrics", async () => {
    const res = await fetch(`${baseUrl}/api/analysis/stats`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.ok(json.stats);
    assert.ok(typeof json.stats.totalAnalyses === "number");
    assert.ok(json.stats.totalAnalyses >= 1);
    assert.ok(typeof json.stats.avgOverallScore === "number");
    assert.ok(Array.isArray(json.stats.topMatchedSkills));
    assert.ok(Array.isArray(json.stats.topMissingSkills));
  });

  await t.test("DELETE /api/analysis/:id removes specific analysis", async () => {
    const res = await fetch(`${baseUrl}/api/analysis/${createdAnalysisId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${authToken}` },
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
  });
});

