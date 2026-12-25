import Job from "../models/Job.js";
import { extractSkillsFromText } from "../services/resumeParser.service.js";

// In-memory store fallback when MongoDB is in standby
export const inMemoryJobs = new Map();

/**
 * @desc    Create a new job description
 * @route   POST /api/jobs
 * @access  Private (JWT protected)
 */
export const createJob = async (req, res) => {
  try {
    const { title, company, description, requiredSkills, experienceLevel } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: "Job title and description are required.",
      });
    }

    // Auto-detect skills from job description text
    const autoExtractedSkills = extractSkillsFromText(description);

    // Merge manual skills and auto-extracted skills
    const providedSkills = Array.isArray(requiredSkills) ? requiredSkills : [];
    const combinedSkills = Array.from(
      new Set([...providedSkills, ...autoExtractedSkills])
    ).sort();

    const userId = req.user?._id || req.user?.id || "mock-user-id";

    // 1. If MongoDB is connected
    if (Job.db?.readyState === 1) {
      const job = await Job.create({
        user: userId,
        title: title.trim(),
        company: (company || "").trim(),
        description: description.trim(),
        requiredSkills: combinedSkills,
        experienceLevel: experienceLevel || "Not Specified",
      });

      return res.status(201).json({
        success: true,
        message: "Job description created successfully.",
        job,
      });
    }

    // 2. In-Memory Fallback Mode
    const newJob = {
      _id: `job_${Date.now()}`,
      user: userId,
      title: title.trim(),
      company: (company || "").trim(),
      description: description.trim(),
      requiredSkills: combinedSkills,
      experienceLevel: experienceLevel || "Not Specified",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    inMemoryJobs.set(newJob._id, newJob);

    return res.status(201).json({
      success: true,
      message: "Job description created successfully.",
      job: newJob,
    });
  } catch (error) {
    console.error("Create Job Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create job description.",
    });
  }
};

/**
 * @desc    Get all jobs for the authenticated user
 * @route   GET /api/jobs
 * @access  Private (JWT protected)
 */
export const getJobs = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (Job.db?.readyState === 1) {
      const jobs = await Job.find({ user: userId }).sort({ createdAt: -1 });
      return res.status(200).json({
        success: true,
        count: jobs.length,
        jobs,
      });
    }

    // In-memory fallback
    const userJobs = Array.from(inMemoryJobs.values()).filter(
      (job) => String(job.user) === String(userId)
    );

    return res.status(200).json({
      success: true,
      count: userJobs.length,
      jobs: userJobs,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch jobs.",
    });
  }
};

/**
 * @desc    Get single job by ID
 * @route   GET /api/jobs/:id
 * @access  Private (JWT protected)
 */
export const getJobById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?._id || req.user?.id;

    if (Job.db?.readyState === 1) {
      const job = await Job.findOne({ _id: id, user: userId });
      if (!job) {
        return res.status(404).json({
          success: false,
          message: "Job not found.",
        });
      }

      return res.status(200).json({
        success: true,
        job,
      });
    }

    const job = inMemoryJobs.get(id);
    if (!job || String(job.user) !== String(userId)) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    return res.status(200).json({
      success: true,
      job,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch job.",
    });
  }
};

/**
 * @desc    Update job by ID
 * @route   PUT /api/jobs/:id
 * @access  Private (JWT protected)
 */
export const updateJob = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?._id || req.user?.id;
    const { title, company, description, requiredSkills, experienceLevel } = req.body;

    let updatedSkills;
    if (description || requiredSkills) {
      const extracted = description ? extractSkillsFromText(description) : [];
      const provided = Array.isArray(requiredSkills) ? requiredSkills : [];
      updatedSkills = Array.from(new Set([...provided, ...extracted])).sort();
    }

    if (Job.db?.readyState === 1) {
      const updateData = {};
      if (title) updateData.title = title.trim();
      if (company !== undefined) updateData.company = company.trim();
      if (description) updateData.description = description.trim();
      if (updatedSkills) updateData.requiredSkills = updatedSkills;
      if (experienceLevel) updateData.experienceLevel = experienceLevel;

      const job = await Job.findOneAndUpdate(
        { _id: id, user: userId },
        { $set: updateData },
        { new: true }
      );

      if (!job) {
        return res.status(404).json({
          success: false,
          message: "Job not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Job updated successfully.",
        job,
      });
    }

    const job = inMemoryJobs.get(id);
    if (!job || String(job.user) !== String(userId)) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    if (title) job.title = title.trim();
    if (company !== undefined) job.company = company.trim();
    if (description) job.description = description.trim();
    if (updatedSkills) job.requiredSkills = updatedSkills;
    if (experienceLevel) job.experienceLevel = experienceLevel;
    job.updatedAt = new Date().toISOString();

    inMemoryJobs.set(id, job);

    return res.status(200).json({
      success: true,
      message: "Job updated successfully.",
      job,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update job.",
    });
  }
};

/**
 * @desc    Delete job by ID
 * @route   DELETE /api/jobs/:id
 * @access  Private (JWT protected)
 */
export const deleteJob = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?._id || req.user?.id;

    if (Job.db?.readyState === 1) {
      const deleted = await Job.findOneAndDelete({ _id: id, user: userId });
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: "Job not found or already deleted.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Job description deleted successfully.",
      });
    }

    const job = inMemoryJobs.get(id);
    if (!job || String(job.user) !== String(userId)) {
      return res.status(404).json({
        success: false,
        message: "Job not found or already deleted.",
      });
    }

    inMemoryJobs.delete(id);

    return res.status(200).json({
      success: true,
      message: "Job description deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to delete job.",
    });
  }
};

