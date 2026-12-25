import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app.js";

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

test("API Endpoints Verification", async (t) => {
  await t.test("GET / returns 200 and welcome message", async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.message, "Welcome to AI Resume Analyzer API");
    assert.equal(json.healthCheck, "/api/health");
  });

  await t.test("GET /api/health returns 200 with server & database status", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.ok(json.timestamp);
    assert.ok(json.environment);
    assert.equal(typeof json.uptimeSeconds, "number");
    assert.ok(json.database, "Should include database status");
    assert.ok("state" in json.database, "Database status should have state property");
    assert.ok("isConnected" in json.database, "Database status should have isConnected property");
  });

  await t.test("GET /api/nonexistent returns 404 with structured error response", async () => {
    const res = await fetch(`${baseUrl}/api/nonexistent`);
    assert.equal(res.status, 404);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(json.message.includes("Resource not found"));
  });
});
