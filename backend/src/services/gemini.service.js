import { GoogleGenAI } from "@google/genai";
import { extractSkillsFromText } from "./resumeParser.service.js";

/**
 * Intelligent algorithmic fallback analysis when Gemini API key is not configured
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
    modelUsed: "Algorithmic Match Engine (Standby)",
    isMockFallback: true,
  };
};

/**
 * Analyzes resume against job description using Google Gemini API or intelligent fallback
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

  try {
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `You are an elite Applicant Tracking System (ATS) auditor and hiring manager.
Analyze the following candidate resume against the provided job description for the role: "${jobTitle}".

--- RESUME TEXT ---
${resumeText.slice(0, 7000)}

--- JOB DESCRIPTION ---
${jobDescription.slice(0, 4000)}

Evaluate the compatibility thoroughly and respond ONLY with a raw JSON object (no markdown, no backticks, no wrap text) matching this schema:
{
  "matchScore": <number between 0 and 100 representing job fit>,
  "atsCompatibilityScore": <number between 0 and 100 representing formatting and keyword ATS compliance>,
  "atsSummary": "<string: concise 2-sentence summary of ATS strengths and readability>",
  "matchedSkills": ["<skill1>", "<skill2>"],
  "missingSkills": ["<skill1>", "<skill2>"],
  "strengths": ["<strength1>", "<strength2>", "<strength3>"],
  "recommendations": ["<recommendation1>", "<recommendation2>", "<recommendation3>"]
}`;

    let candidateText = "";
    let activeModelName = "gemini-3.5-flash";

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });
      candidateText = response?.text || "";
    } catch (primaryErr) {
      console.warn("Primary model (gemini-3.5-flash) busy, trying gemini-3.5-flash-lite:", primaryErr.message);
      activeModelName = "gemini-3.5-flash-lite";
      const fallbackResponse = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt,
      });
      candidateText = fallbackResponse?.text || "";
    }

    // Clean any markdown fences if present
    const cleanJsonText = candidateText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    const parsedJson = JSON.parse(cleanJsonText);

    return {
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
  } catch (error) {
    console.error("⚠️  [Gemini Service Error] Gemini call failed, falling back to algorithmic analyzer:", error.message);
    return calculateAlgorithmicMatch(resumeText, jobDescription);
  }
};

