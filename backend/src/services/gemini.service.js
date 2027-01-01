import { GoogleGenAI } from "@google/genai";
import crypto from "crypto";
import { extractSkillsFromText } from "./resumeParser.service.js";

// Reuse Gemini client instance instead of recreating per request
let cachedClient = null;
let cachedApiKey = null;

const getGeminiClient = (apiKey) => {
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }
  return cachedClient;
};

// Short-lived in-memory cache for identical resume + JD pairs (10 min TTL)
const analysisCache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;

const getCacheKey = (resumeText, jobDescription, jobTitle) =>
  crypto
    .createHash("sha256")
    .update(`${jobTitle || ""}\0${resumeText}\0${jobDescription}`)
    .digest("hex");

const setCachedResult = (key, value) => {
  if (analysisCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = analysisCache.keys().next().value;
    if (oldestKey) analysisCache.delete(oldestKey);
  }
  analysisCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
};

/**
 * Race a promise against a hard timeout so requests never hang.
 */
const withTimeout = (promise, ms, label = "Operation") => {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
};

/**
 * Intelligent algorithmic fallback analysis when Gemini API key is not configured or slow
 */
export const calculateAlgorithmicMatch = (resumeText, jobDescription) => {
  const resumeSkills = extractSkillsFromText(resumeText);
  const jobSkills = extractSkillsFromText(jobDescription);

  const matchedSkills = jobSkills.filter((skill) =>
    resumeSkills.some((rs) => rs.toLowerCase() === skill.toLowerCase())
  );

  const missingSkills = jobSkills.filter(
    (skill) => !resumeSkills.some((rs) => rs.toLowerCase() === skill.toLowerCase())
  );

  // Calculate scores
  const matchRatio = jobSkills.length > 0 ? matchedSkills.length / jobSkills.length : 0.75;
  const matchScore = Math.min(100, Math.max(35, Math.round(matchRatio * 100)));

  // ATS score heuristic based on length, formatting, and presence of standard sections
  let atsScore = 70;
  if (resumeText.length > 500 && resumeText.length < 5000) atsScore += 10;
  if (/education|degree|university|bachelor|master/i.test(resumeText)) atsScore += 5;
  if (/experience|work history|employment/i.test(resumeText)) atsScore += 10;
  if (matchedSkills.length >= 3) atsScore += 5;
  const atsCompatibilityScore = Math.min(98, Math.max(50, atsScore));

  const recommendations = [];
  if (missingSkills.length > 0) {
    recommendations.push(
      `Incorporate key target keywords in your experience bullets: ${missingSkills.slice(0, 4).join(", ")}.`
    );
  }
  recommendations.push("Quantify past accomplishments with tangible metrics (e.g., % improvement, latency reduction, user growth).");
  recommendations.push("Ensure your job titles and summary closely align with the target position role.");

  const strengths = [];
  if (matchedSkills.length > 0) {
    strengths.push(`Strong overlap with core required technologies: ${matchedSkills.slice(0, 5).join(", ")}.`);
  }
  strengths.push("Clear demonstration of domain relevant project and work experience.");

  return {
    matchScore,
    atsCompatibilityScore,
    atsSummary: "The resume contains clear section headers and relevant keywords. Enhancing quantifiable business outcomes will further improve ATS ranking.",
    matchedSkills,
    missingSkills,
    strengths,
    recommendations,
    modelUsed: "Algorithmic Match Engine (Fast Fallback)",
    isMockFallback: true,
  };
};

/**
 * Analyzes resume against job description using Google Gemini API (fast JSON mode with timeout)
 * or intelligent algorithmic fallback so results return in seconds.
 * @param {string} resumeText - Full text extracted from resume
 * @param {string} jobDescription - Full text of target job posting
 * @param {string} jobTitle - Optional target role title
 * @returns {Promise<object>} - Structured analysis response
 */
export const analyzeResumeWithGemini = async (resumeText, jobDescription, jobTitle = "Target Role") => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey.trim() === "" || apiKey === "your_gemini_api_key_here") {
    console.log("ℹ️  [Gemini Service] No active GEMINI_API_KEY detected. Using algorithmic ATS analysis engine.");
    return calculateAlgorithmicMatch(resumeText, jobDescription);
  }

  // Return cached analysis immediately if identical resume + JD was analyzed recently
  const cacheKey = getCacheKey(resumeText, jobDescription, jobTitle);
  const cached = analysisCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.value, fromCache: true };
  }

  try {
    const ai = getGeminiClient(apiKey);

    // Compact prompt & trimmed context drastically reduce Gemini latency
    const prompt = `ATS auditor: compare this resume to the "${jobTitle}" job description.
Return ONLY valid JSON:
{"matchScore":0-100,"atsCompatibilityScore":0-100,"atsSummary":"2 concise sentences","matchedSkills":[],"missingSkills":[],"strengths":["max 3"],"recommendations":["max 3"]}

RESUME:
${resumeText.slice(0, 4500)}

JOB DESCRIPTION:
${jobDescription.slice(0, 2500)}`;

    const generationConfig = {
      responseMimeType: "application/json",
      temperature: 0.2,
      maxOutputTokens: 512,
    };

    let candidateText = "";
    // Try low-latency lite model first with a strict timeout
    let activeModelName = "gemini-3.5-flash-lite";

    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: "gemini-3.5-flash-lite",
          contents: prompt,
          config: generationConfig,
        }),
        6000,
        "gemini-3.5-flash-lite"
      );
      candidateText = response?.text || "";
    } catch (liteErr) {
      console.warn("Primary fast model (gemini-3.5-flash-lite) unavailable/slow, trying fallback:", liteErr.message);
      // Only spend extra time trying secondary model if primary failed quickly (not timeout)
      if (!/timed out/i.test(liteErr.message)) {
        activeModelName = "gemini-3.5-flash";
        const fallbackResponse = await withTimeout(
          ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: prompt,
            config: generationConfig,
          }),
          4500,
          "gemini-3.5-flash"
        );
        candidateText = fallbackResponse?.text || "";
      } else {
        throw liteErr;
      }
    }

    // Clean any accidental markdown fences
    const cleanJsonText = candidateText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    const parsedJson = JSON.parse(cleanJsonText);

    const result = {
      matchScore: Number(parsedJson.matchScore) || 75,
      atsCompatibilityScore: Number(parsedJson.atsCompatibilityScore) || 80,
      atsSummary: parsedJson.atsSummary || "Solid baseline ATS compatibility.",
      matchedSkills: Array.isArray(parsedJson.matchedSkills) ? parsedJson.matchedSkills : [],
      missingSkills: Array.isArray(parsedJson.missingSkills) ? parsedJson.missingSkills : [],
      strengths: Array.isArray(parsedJson.strengths) ? parsedJson.strengths : [],
      recommendations: Array.isArray(parsedJson.recommendations) ? parsedJson.recommendations : [],
      modelUsed: activeModelName,
      isMockFallback: false,
    };

    setCachedResult(cacheKey, result);
    return result;
  } catch (error) {
    console.error("⚠️  [Gemini Service Error] Falling back to fast algorithmic analyzer:", error.message);
    return calculateAlgorithmicMatch(resumeText, jobDescription);
  }
};

