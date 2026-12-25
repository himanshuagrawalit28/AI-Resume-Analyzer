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

/**
 * @desc    Get currently logged in user profile
 * @route   GET /api/auth/me
 * @access  Private (Bearer token)
 */
export const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve profile.",
    });
  }
};

/**
 * @desc    Update user profile (personal info, contact, education, resume)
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
      resumeId,
    } = req.body;

    if (User.db?.readyState === 1) {
      const updateData = {};
      if (name) updateData.name = name.trim();
      if (headline !== undefined) updateData.headline = headline.trim();
      if (phone !== undefined) updateData.phone = phone.trim();
      if (location !== undefined) updateData.location = location.trim();
      if (linkedin !== undefined) updateData.linkedin = linkedin.trim();
      if (github !== undefined) updateData.github = github.trim();
      if (portfolio !== undefined) updateData.portfolio = portfolio.trim();
      if (bio !== undefined) updateData.bio = bio.trim();
      if (skills !== undefined) updateData.skills = Array.isArray(skills) ? skills : [];
      if (education !== undefined) updateData.education = Array.isArray(education) ? education : [];
      if (resumeId !== undefined) updateData.resumeId = resumeId;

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
        user: updatedUser,
      });
    }

    // In-memory fallback
    const userEmail = req.user?.email;
    let memUser = inMemoryUsers.get(userEmail);
    if (!memUser) {
      memUser = { ...req.user };
    }

    if (name) memUser.name = name.trim();
    if (headline !== undefined) memUser.headline = headline.trim();
    if (phone !== undefined) memUser.phone = phone.trim();
    if (location !== undefined) memUser.location = location.trim();
    if (linkedin !== undefined) memUser.linkedin = linkedin.trim();
    if (github !== undefined) memUser.github = github.trim();
    if (portfolio !== undefined) memUser.portfolio = portfolio.trim();
    if (bio !== undefined) memUser.bio = bio.trim();
    if (skills !== undefined) memUser.skills = Array.isArray(skills) ? skills : [];
    if (education !== undefined) memUser.education = Array.isArray(education) ? education : [];
    if (resumeId !== undefined) memUser.resumeId = resumeId;
    memUser.updatedAt = new Date().toISOString();

    if (userEmail) {
      inMemoryUsers.set(userEmail, memUser);
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: memUser,
    });
  } catch (error) {
    console.error("Update Profile Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update profile.",
    });
  }
};
