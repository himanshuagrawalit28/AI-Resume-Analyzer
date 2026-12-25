import Resume from "../models/Resume.js";
import { parsePdfBuffer } from "../services/resumeParser.service.js";

/**
 * @desc    Upload and parse PDF resume
 * @route   POST /api/resumes/upload
 * @access  Private (JWT protected)
 */
export const uploadResume = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: "No PDF file received. Please provide a PDF under the 'resume' field.",
      });
    }

    const { originalname, size, buffer } = req.file;

    // Parse PDF text, skills, and metadata
    const parsedData = await parsePdfBuffer(buffer);

    let resumeRecord;
    const userId = req.user?._id || req.user?.id || "mock-user-id";

    // If MongoDB is connected, persist to database
    if (Resume.db?.readyState === 1) {
      resumeRecord = await Resume.create({
        user: userId,
        fileName: originalname,
        fileSize: size,
        extractedText: parsedData.text,
        skills: parsedData.skills,
      });
    } else {
      // In-memory fallback if database is not connected
      resumeRecord = {
        _id: `res_${Date.now()}`,
        user: userId,
        fileName: originalname,
        fileSize: size,
        extractedText: parsedData.text,
        skills: parsedData.skills,
        createdAt: new Date().toISOString(),
      };
    }

    return res.status(201).json({
      success: true,
      message: "Resume uploaded and parsed successfully.",
      resume: resumeRecord,
      meta: {
        pageCount: parsedData.pageCount,
        wordCount: parsedData.wordCount,
        characterCount: parsedData.characterCount,
        detectedSkillsCount: parsedData.skills.length,
        contact: parsedData.contact,
      },
    });
  } catch (error) {
    console.error("Upload & Parsing Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to process resume.",
    });
  }
};

/**
 * @desc    Get all resumes for the current authenticated user
 * @route   GET /api/resumes
 * @access  Private (JWT protected)
 */
export const getUserResumes = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (Resume.db?.readyState === 1) {
      const resumes = await Resume.find({ user: userId }).sort({ createdAt: -1 });
      return res.status(200).json({
        success: true,
        count: resumes.length,
        resumes,
      });
    }

    return res.status(200).json({
      success: true,
      count: 0,
      resumes: [],
      message: "Database in standby mode.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch resumes.",
    });
  }
};

/**
 * @desc    Get single resume by ID
 * @route   GET /api/resumes/:id
 * @access  Private (JWT protected)
 */
export const getResumeById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?._id || req.user?.id;

    if (Resume.db?.readyState === 1) {
      const resume = await Resume.findOne({ _id: id, user: userId });
      if (!resume) {
        return res.status(404).json({
          success: false,
          message: "Resume not found.",
        });
      }

      return res.status(200).json({
        success: true,
        resume,
      });
    }

    return res.status(404).json({
      success: false,
      message: "Resume not found.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch resume.",
    });
  }
};

/**
 * @desc    Delete resume by ID
 * @route   DELETE /api/resumes/:id
 * @access  Private (JWT protected)
 */
export const deleteResume = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?._id || req.user?.id;

    if (Resume.db?.readyState === 1) {
      const deleted = await Resume.findOneAndDelete({ _id: id, user: userId });
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: "Resume not found or already deleted.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Resume deleted successfully.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Resume deleted.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to delete resume.",
    });
  }
};

