import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { getDatabaseStatus } from "../src/config/db.js";
import { User, Resume, Job, Analysis } from "../src/models/index.js";

test("Database Configuration & Status", async (t) => {
  await t.test("getDatabaseStatus returns valid status object", () => {
    const status = getDatabaseStatus();
    assert.ok(status, "Status should be defined");
    assert.ok("state" in status, "Status should contain state");
    assert.ok("isConnected" in status, "Status should contain isConnected");
    assert.equal(typeof status.isConnected, "boolean");
    assert.equal(status.state, "disconnected");
  });
});

test("Mongoose Models Schema Validation", async (t) => {
  await t.test("User Model: rejects missing required fields", async () => {
    const user = new User({});
    await assert.rejects(
      async () => await user.validate(),
      (err) => {
        assert.ok(err.errors.name, "Name is required");
        assert.ok(err.errors.email, "Email is required");
        assert.ok(err.errors.password, "Password is required");
        return true;
      }
    );
  });

  await t.test("User Model: rejects invalid email format", async () => {
    const user = new User({
      name: "John Doe",
      email: "invalid-email-string",
      password: "securePassword123",
    });
    await assert.rejects(
      async () => await user.validate(),
      (err) => {
        assert.ok(err.errors.email, "Email format validation failed");
        return true;
      }
    );
  });

  await t.test("User Model: validates valid user data successfully", async () => {
    const user = new User({
      name: "John Doe",
      email: "john@example.com",
      password: "securePassword123",
      role: "user",
    });
    await user.validate();
    assert.equal(user.email, "john@example.com");
  });

  await t.test("Resume Model: rejects missing required fields", async () => {
    const resume = new Resume({});
    await assert.rejects(
      async () => await resume.validate(),
      (err) => {
        assert.ok(err.errors.user, "User reference is required");
        assert.ok(err.errors.fileName, "File name is required");
        return true;
      }
    );
  });

  await t.test("Resume Model: validates valid resume data successfully", async () => {
    const validUserId = new mongoose.Types.ObjectId();
    const resume = new Resume({
      user: validUserId,
      fileName: "john_doe_resume.pdf",
      extractedText: "Experienced Software Engineer with Node.js & React skills...",
      skills: ["JavaScript", "Node.js", "React", "MongoDB"],
    });
    await resume.validate();
    assert.equal(resume.skills.length, 4);
  });

  await t.test("Job Model: rejects missing title or description", async () => {
    const job = new Job({});
    await assert.rejects(
      async () => await job.validate(),
      (err) => {
        assert.ok(err.errors.title, "Title is required");
        assert.ok(err.errors.description, "Description is required");
        return true;
      }
    );
  });

  await t.test("Job Model: validates valid job data successfully", async () => {
    const job = new Job({
      title: "Full Stack Engineer",
      company: "Tech Corp",
      description: "Looking for an engineer skilled in Node.js and React",
      requiredSkills: ["Node.js", "React", "MongoDB"],
      experienceLevel: "Mid",
    });
    await job.validate();
    assert.equal(job.title, "Full Stack Engineer");
  });

  await t.test("Analysis Model: rejects missing user or resume references", async () => {
    const analysis = new Analysis({});
    await assert.rejects(
      async () => await analysis.validate(),
      (err) => {
        assert.ok(err.errors.user, "User is required");
        assert.ok(err.errors.resume, "Resume is required");
        return true;
      }
    );
  });

  await t.test("Analysis Model: validates valid analysis data successfully", async () => {
    const validUserId = new mongoose.Types.ObjectId();
    const validResumeId = new mongoose.Types.ObjectId();
    const analysis = new Analysis({
      user: validUserId,
      resume: validResumeId,
      jobTitle: "Full Stack Engineer",
      matchScore: 85,
      atsCompatibilityScore: 90,
      matchedSkills: ["Node.js", "React"],
      missingSkills: ["Docker"],
      recommendations: ["Add Docker certification"],
    });
    await analysis.validate();
    assert.equal(analysis.matchScore, 85);
  });
});
