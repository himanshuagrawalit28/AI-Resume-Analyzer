import User from "../models/User.js";
import { generateToken } from "../utils/jwt.js";
import bcrypt from "bcryptjs";

// In-memory store fallback when MongoDB Atlas / local MongoDB is not yet connected
export const inMemoryUsers = new Map();

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Validate presence of required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, email, and password.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // 1. If MongoDB is connected, persist to MongoDB
    if (User.db?.readyState === 1) {
      const existingUser = await User.findOne({ email: normalizedEmail });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "An account with this email already exists.",
        });
      }

      const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password,
        role: role || "user",
      });

      const token = generateToken({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      });

      return res.status(201).json({
        success: true,
        message: "Account registered successfully.",
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        },
      });
    }

    // 2. In-Memory Fallback Mode (allows immediate registration without local MongoDB daemon)
    if (inMemoryUsers.has(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = {
      _id: `usr_${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: role || "user",
      createdAt: new Date().toISOString(),
    };

    inMemoryUsers.set(normalizedEmail, newUser);

    const token = generateToken({
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
    });

    return res.status(201).json({
      success: true,
      message: "Account registered successfully.",
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        createdAt: newUser.createdAt,
      },
    });
  } catch (error) {
    console.error("Register Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to register user.",
    });
  }
};

/**
 * @desc    Authenticate user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide both email and password.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // 1. If MongoDB is connected
    if (User.db?.readyState === 1) {
      const user = await User.findOne({ email: normalizedEmail }).select("+password");
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Invalid email or password.",
        });
      }

      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: "Invalid email or password.",
        });
      }

      const token = generateToken({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Login successful.",
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        },
      });
    }

    // 2. In-Memory Fallback Mode
    const user = inMemoryUsers.get(normalizedEmail);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = generateToken({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Login Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to authenticate.",
    });
  }
};

const sanitizeUser = (userDoc) => {
  if (!userDoc) return null;
  const raw = typeof userDoc.toObject === "function" ? userDoc.toObject() : { ...userDoc };
  delete raw.password;
  if (raw._id && !raw.id) raw.id = raw._id;
  return raw;
};

/**
 * @desc    Get currently logged in user profile
 * @route   GET /api/auth/me
 * @access  Private (Bearer token)
 */
export const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: sanitizeUser(req.user),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve profile.",
    });
  }
};

/**
 * @desc    Update user profile (only authenticated user's own record)
 * @route   PUT /api/auth/profile
 * @access  Private (Bearer token)
 */
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const {
      name,
      headline,
      phone,
      location,
      linkedin,
      github,
      portfolio,
      bio,
      skills,
      education,
      projects,
      experience,
      certifications,
      preferredLocations,
      preferredJobType,
      expectedSalary,
      resumeId,
    } = req.body;

    // Basic validation
    if (name !== undefined && (!String(name).trim() || String(name).trim().length > 100)) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 1 and 100 characters.",
      });
    }

    const allowedJobTypes = ["Full-Time", "Internship", "Contract", "Any"];
    if (preferredJobType !== undefined && !allowedJobTypes.includes(preferredJobType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid preferred job type.",
      });
    }

    const buildUpdateData = () => {
      const updateData = {};
      if (name !== undefined) updateData.name = String(name).trim();
      if (headline !== undefined) updateData.headline = String(headline).trim();
      if (phone !== undefined) updateData.phone = String(phone).trim();
      if (location !== undefined) updateData.location = String(location).trim();
      if (linkedin !== undefined) updateData.linkedin = String(linkedin).trim();
      if (github !== undefined) updateData.github = String(github).trim();
      if (portfolio !== undefined) updateData.portfolio = String(portfolio).trim();
      if (bio !== undefined) updateData.bio = String(bio).trim();
      if (skills !== undefined) updateData.skills = Array.isArray(skills) ? skills : [];
      if (education !== undefined) updateData.education = Array.isArray(education) ? education : [];
      if (projects !== undefined) updateData.projects = Array.isArray(projects) ? projects : [];
      if (experience !== undefined) updateData.experience = Array.isArray(experience) ? experience : [];
      if (certifications !== undefined) {
        updateData.certifications = Array.isArray(certifications) ? certifications : [];
      }
      if (preferredLocations !== undefined) {
        updateData.preferredLocations = Array.isArray(preferredLocations) ? preferredLocations : [];
      }
      if (preferredJobType !== undefined) updateData.preferredJobType = preferredJobType;
      if (expectedSalary !== undefined) updateData.expectedSalary = String(expectedSalary).trim();
      if (resumeId !== undefined) updateData.resumeId = resumeId;
      return updateData;
    };

    const updateData = buildUpdateData();

    if (User.db?.readyState === 1) {
      const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $set: updateData },
        { new: true, runValidators: true }
      ).select("-password");

      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          message: "User not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Profile updated successfully.",
        user: sanitizeUser(updatedUser),
      });
    }

    // In-memory fallback (never leak password hash)
    const userEmail = req.user?.email;
    let memUser = inMemoryUsers.get(userEmail);
    if (!memUser) {
      memUser = { ...req.user };
    }

    Object.assign(memUser, updateData, { updatedAt: new Date().toISOString() });

    if (userEmail) {
      inMemoryUsers.set(userEmail, memUser);
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: sanitizeUser(memUser),
    });
  } catch (error) {
    console.error("Update Profile Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update profile.",
    });
  }
};
