import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app.js";
import { generateToken } from "../src/utils/jwt.js";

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

test("Job Description Management API Endpoints", async (t) => {
  const authToken = generateToken({
    id: "660000000000000000000010",
    email: "recruiter@example.com",
    role: "user",
  });

  let createdJobId;

  await t.test("POST /api/jobs fails when unauthenticated (401)", async () => {
    const res = await fetch(`${baseUrl}/api/jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Frontend Engineer" }),
    });

    assert.equal(res.status, 401);
  });

  await t.test("POST /api/jobs fails when title or description is missing (400)", async () => {
    const res = await fetch(`${baseUrl}/api/jobs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ title: "Only Title Provided" }),
    });

    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(json.message.includes("Job title and description are required"));
  });

  await t.test("POST /api/jobs successfully creates job with auto-extracted skills", async () => {
    const jobPayload = {
      title: "Senior Full Stack Developer",
      company: "CloudScale Technologies",
      experienceLevel: "Senior",
      description:
        "We are looking for a Senior Developer proficient in React, Node.js, TypeScript, PostgreSQL, and AWS to lead our microservices migration.",
    };

    const res = await fetch(`${baseUrl}/api/jobs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(jobPayload),
    });

    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.ok(json.job);
    assert.equal(json.job.title, jobPayload.title);
    assert.equal(json.job.company, jobPayload.company);
    assert.ok(Array.isArray(json.job.requiredSkills));
    assert.ok(json.job.requiredSkills.includes("React"));
    assert.ok(json.job.requiredSkills.includes("Node"));
    assert.ok(json.job.requiredSkills.includes("TypeScript"));
    assert.ok(json.job.requiredSkills.includes("AWS"));

    createdJobId = json.job._id;
  });

  await t.test("GET /api/jobs retrieves user's list of jobs", async () => {
    const res = await fetch(`${baseUrl}/api/jobs`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.ok(Array.isArray(json.jobs));
    assert.ok(json.jobs.length >= 1);
  });

  await t.test("GET /api/jobs/:id retrieves specific job by ID", async () => {
    const res = await fetch(`${baseUrl}/api/jobs/${createdJobId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(json.job._id, createdJobId);
  });

  await t.test("PUT /api/jobs/:id updates job title and description", async () => {
    const updatedPayload = {
      title: "Lead Full Stack Developer",
      description: "Updated description now requiring Python and Docker expertise.",
    };

    const res = await fetch(`${baseUrl}/api/jobs/${createdJobId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(updatedPayload),
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(json.job.title, "Lead Full Stack Developer");
    assert.ok(json.job.requiredSkills.includes("Python"));
    assert.ok(json.job.requiredSkills.includes("Docker"));
  });

  await t.test("DELETE /api/jobs/:id deletes the job", async () => {
    const res = await fetch(`${baseUrl}/api/jobs/${createdJobId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${authToken}` },
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
  });
});

