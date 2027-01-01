import Analysis from "../models/Analysis.js";
import Resume from "../models/Resume.js";
import Job from "../models/Job.js";
import { analyzeResumeWithGemini } from "../services/gemini.service.js";
import { inMemoryJobs } from "./job.controller.js";

// In-memory fallback store
export const inMemoryAnalyses = new Map();

/**
 * @desc    Run Gemini AI analysis on resume vs job description
 * @route   POST /api/analysis/match
 * @access  Private (JWT protected)
 */
export const runAnalysis = async (req, res) => {
  try {
    const { resumeId, jobId, resumeText, jobDescription, jobTitle } = req.body;
    const userId = req.user?._id || req.user?.id || "mock-user-id";

    let finalResumeText = resumeText || "";
    let finalJobDescription = jobDescription || "";
    let finalJobTitle = jobTitle || "Target Role";
    let foundResume = null;
    let foundJob = null;

    // Fetch resume and job in parallel if IDs provided
    const fetchTasks = [];

    if (resumeId) {
      if (Resume.db?.readyState === 1) {
        fetchTasks.push(
          Resume.findOne({ _id: resumeId, user: userId }).then((doc) => {
            foundResume = doc;
            if (doc) finalResumeText = doc.extractedText || finalResumeText;
          })
        );
      }
    }

    if (jobId) {
      if (Job.db?.readyState === 1) {
        fetchTasks.push(
          Job.findOne({ _id: jobId, user: userId }).then((doc) => {
            foundJob = doc;
            if (doc) {
              finalJobDescription = doc.description || finalJobDescription;
              finalJobTitle = doc.title || finalJobTitle;
            }
          })
        );
      } else {
        const memJob = inMemoryJobs.get(jobId);
        if (memJob) {
          finalJobDescription = memJob.description || finalJobDescription;
          finalJobTitle = memJob.title || finalJobTitle;
        }
      }
    }

    if (fetchTasks.length > 0) {
      await Promise.all(fetchTasks);
    }

    if (!finalResumeText || !finalJobDescription) {
      return res.status(400).json({
        success: false,
        message: "Both resume text and job description are required to run an AI match analysis.",
      });
    }

    // Call Gemini AI analysis service
    const analysisResult = await analyzeResumeWithGemini(
      finalResumeText,
      finalJobDescription,
      finalJobTitle
    );

    let savedRecord;

    // 1. If MongoDB is connected, save to database
    if (Analysis.db?.readyState === 1) {
      savedRecord = await Analysis.create({
        user: userId,
        resume: foundResume ? foundResume._id : (resumeId || "660000000000000000000099"),
        job: foundJob ? foundJob._id : (jobId || null),
        jobTitle: finalJobTitle,
        matchScore: analysisResult.matchScore,
        atsCompatibilityScore: analysisResult.atsCompatibilityScore,
        matchedSkills: analysisResult.matchedSkills,
        missingSkills: analysisResult.missingSkills,
        recommendations: analysisResult.recommendations,
        rawAiResponse: {
          strengths: analysisResult.strengths,
          atsSummary: analysisResult.atsSummary,
          modelUsed: analysisResult.modelUsed,
          isMockFallback: analysisResult.isMockFallback,
        },
      });
    } else {
      // 2. In-Memory Fallback
      savedRecord = {
        _id: `analysis_${Date.now()}`,
        user: userId,
        resume: resumeId || "mock_resume_id",
        job: jobId || null,
        jobTitle: finalJobTitle,
        matchScore: analysisResult.matchScore,
        atsCompatibilityScore: analysisResult.atsCompatibilityScore,
        matchedSkills: analysisResult.matchedSkills,
        missingSkills: analysisResult.missingSkills,
        recommendations: analysisResult.recommendations,
        rawAiResponse: {
          strengths: analysisResult.strengths,
          atsSummary: analysisResult.atsSummary,
          modelUsed: analysisResult.modelUsed,
          isMockFallback: analysisResult.isMockFallback,
        },
        createdAt: new Date().toISOString(),
      };
      inMemoryAnalyses.set(savedRecord._id, savedRecord);
    }

    return res.status(201).json({
      success: true,
      message: "AI Resume & Job match analysis completed successfully.",
      analysis: savedRecord,
    });
  } catch (error) {
    console.error("Run Analysis Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to analyze resume with AI.",
    });
  }
};

/**
 * @desc    Get aggregated analysis statistics and metrics
 * @route   GET /api/analysis/stats
 * @access  Private (JWT protected)
 */
export const getAnalysisStats = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    let records = [];

    if (Analysis.db?.readyState === 1) {
      records = await Analysis.find({ user: userId }).sort({ createdAt: -1 });
    } else {
      records = Array.from(inMemoryAnalyses.values()).filter(
        (a) => String(a.user) === String(userId)
      );
    }

    const totalAnalyses = records.length;
    if (totalAnalyses === 0) {
      return res.status(200).json({
        success: true,
        stats: {
          totalAnalyses: 0,
          avgMatchScore: 0,
          avgAtsScore: 0,
          avgOverallScore: 0,
          topMatchedSkills: [],
          topMissingSkills: [],
          recentAnalyses: [],
        },
      });
    }

    const totalMatch = records.reduce((acc, r) => acc + (r.matchScore || 0), 0);
    const totalAts = records.reduce((acc, r) => acc + (r.atsCompatibilityScore || 0), 0);
    const avgMatchScore = Math.round(totalMatch / totalAnalyses);
    const avgAtsScore = Math.round(totalAts / totalAnalyses);
    const avgOverallScore = Math.round(avgAtsScore * 0.55 + avgMatchScore * 0.45);

    // Aggregate skill frequencies
    const missingSkillCounts = {};
    const matchedSkillCounts = {};

    records.forEach((r) => {
      (r.missingSkills || []).forEach((skill) => {
        missingSkillCounts[skill] = (missingSkillCounts[skill] || 0) + 1;
      });
      (r.matchedSkills || []).forEach((skill) => {
        matchedSkillCounts[skill] = (matchedSkillCounts[skill] || 0) + 1;
      });
    });

    const topMissingSkills = Object.entries(missingSkillCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));

    const topMatchedSkills = Object.entries(matchedSkillCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));

    return res.status(200).json({
      success: true,
      stats: {
        totalAnalyses,
        avgMatchScore,
        avgAtsScore,
        avgOverallScore,
        topMatchedSkills,
        topMissingSkills,
        recentAnalyses: records.slice(0, 6),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to calculate analysis statistics.",
    });
  }
};

/**
 * @desc    Get all analysis records for authenticated user
 * @route   GET /api/analysis
 * @access  Private (JWT protected)
 */
export const getUserAnalyses = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (Analysis.db?.readyState === 1) {
      const records = await Analysis.find({ user: userId }).sort({ createdAt: -1 });
      return res.status(200).json({
        success: true,
        count: records.length,
        analyses: records,
      });
    }

    const records = Array.from(inMemoryAnalyses.values()).filter(
      (a) => String(a.user) === String(userId)
    );

    return res.status(200).json({
      success: true,
      count: records.length,
      analyses: records,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch analysis history.",
    });
  }
};

/**
 * @desc    Get single analysis by ID
 * @route   GET /api/analysis/:id
 * @access  Private (JWT protected)
 */
export const getAnalysisById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?._id || req.user?.id;

    if (Analysis.db?.readyState === 1) {
      const analysis = await Analysis.findOne({ _id: id, user: userId });
      if (!analysis) {
        return res.status(404).json({
          success: false,
          message: "Analysis record not found.",
        });
      }
      return res.status(200).json({ success: true, analysis });
    }

    const analysis = inMemoryAnalyses.get(id);
    if (!analysis || String(analysis.user) !== String(userId)) {
      return res.status(404).json({
        success: false,
        message: "Analysis record not found.",
      });
    }

    return res.status(200).json({ success: true, analysis });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch analysis record.",
    });
  }
};

/**
 * @desc    Delete analysis record by ID
 * @route   DELETE /api/analysis/:id
 * @access  Private (JWT protected)
 */
export const deleteAnalysis = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?._id || req.user?.id;

    if (Analysis.db?.readyState === 1) {
      const deleted = await Analysis.findOneAndDelete({ _id: id, user: userId });
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: "Analysis record not found or already deleted.",
        });
      }
      return res.status(200).json({
        success: true,
        message: "Analysis record deleted successfully.",
      });
    }

    const analysis = inMemoryAnalyses.get(id);
    if (!analysis || String(analysis.user) !== String(userId)) {
      return res.status(404).json({
        success: false,
        message: "Analysis record not found or already deleted.",
      });
    }

    inMemoryAnalyses.delete(id);

    return res.status(200).json({
      success: true,
      message: "Analysis record deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to delete analysis record.",
    });
  }
};
