import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import bcrypt from "bcryptjs";
import app from "../src/app.js";
import { generateToken, verifyToken } from "../src/utils/jwt.js";
import User from "../src/models/User.js";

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

test("JWT Utilities", async (t) => {
  const payload = { id: "test-user-123", email: "test@example.com", role: "user" };

  await t.test("generates and verifies valid token", () => {
    const token = generateToken(payload);
    assert.ok(typeof token === "string", "Token should be a string");
    
    const decoded = verifyToken(token);
    assert.equal(decoded.id, payload.id);
    assert.equal(decoded.email, payload.email);
    assert.equal(decoded.role, payload.role);
  });

  await t.test("rejects invalid or tampered token", () => {
    assert.throws(
      () => verifyToken("invalid.tampered.token"),
      (err) => {
        assert.ok(err);
        return true;
      }
    );
  });
});

test("Bcrypt Password Hashing & Comparison", async (t) => {
  await t.test("hashes and matches candidate password correctly", async () => {
    const rawPassword = "mySecurePassword2026!";
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(rawPassword, salt);

    const match = await bcrypt.compare(rawPassword, hash);
    const mismatch = await bcrypt.compare("wrongPassword", hash);

    assert.equal(match, true, "Correct password should match");
    assert.equal(mismatch, false, "Incorrect password should not match");
  });
});

test("Authentication API Endpoints", async (t) => {
  await t.test("POST /api/auth/register fails when required fields are missing", async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "missing@example.com" }),
    });

    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(json.message.includes("provide name, email, and password"));
  });

  await t.test("POST /api/auth/register fails if password is too short", async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test User",
        email: "test@example.com",
        password: "123",
      }),
    });

    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(json.message.includes("at least 6 characters"));
  });

  await t.test("POST /api/auth/login fails when credentials are missing", async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "onlyemail@example.com" }),
    });

    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(json.message.includes("provide both email and password"));
  });

  await t.test("POST /api/auth/register successfully registers new user and returns token", async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Alice Developer",
        email: "alice@example.com",
        password: "securePassword123!",
      }),
    });

    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.ok(json.token);
    assert.equal(json.user.email, "alice@example.com");
    assert.equal(json.user.name, "Alice Developer");
  });

  await t.test("POST /api/auth/register rejects duplicate email", async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Alice Clone",
        email: "alice@example.com",
        password: "anotherPassword123!",
      }),
    });

    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(json.message.includes("already exists"));
  });

  await t.test("POST /api/auth/login successfully logs in registered user", async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "alice@example.com",
        password: "securePassword123!",
      }),
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.ok(json.token);
    assert.equal(json.user.email, "alice@example.com");
  });

  await t.test("POST /api/auth/login rejects incorrect password", async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "alice@example.com",
        password: "wrongPassword999!",
      }),
    });

    assert.equal(res.status, 401);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(json.message.includes("Invalid email or password"));
  });

  await t.test("GET /api/auth/me returns 401 when no token is supplied", async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(res.status, 401);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(json.message.includes("No token provided"));
  });

  await t.test("GET /api/auth/me returns 401 when an invalid token is supplied", async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: "Bearer bogus.token.value" },
    });
    assert.equal(res.status, 401);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(json.message.includes("Invalid token"));
  });

  await t.test("GET /api/auth/me returns 200 with user profile when valid token provided", async () => {
    const validToken = generateToken({
      id: "660000000000000000000001",
      email: "authenticated@example.com",
      role: "user",
    });

    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${validToken}` },
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(json.user.email, "authenticated@example.com");
  });

  await t.test("PUT /api/auth/profile updates personal, educational & contact details", async () => {
    const validToken = generateToken({
      id: "660000000000000000000001",
      email: "alice@example.com",
      role: "user",
    });

    const res = await fetch(`${baseUrl}/api/auth/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${validToken}`,
      },
      body: JSON.stringify({
        headline: "Senior Cloud & AI Engineer",
        phone: "+1 (555) 019-2834",
        location: "San Francisco, CA",
        linkedin: "https://linkedin.com/in/alicedev",
        github: "https://github.com/alicedev",
        skills: ["React", "Node.js", "Gemini", "MongoDB"],
        education: [
          {
            institution: "Stanford University",
            degree: "Master of Science",
            fieldOfStudy: "Computer Science",
            graduationYear: 2024,
          },
        ],
      }),
    });

    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(json.user.headline, "Senior Cloud & AI Engineer");
    assert.equal(json.user.phone, "+1 (555) 019-2834");
    assert.ok(json.user.skills.includes("Gemini"));
    assert.equal(json.user.education[0].institution, "Stanford University");
  });
});

