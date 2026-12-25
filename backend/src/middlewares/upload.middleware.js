import multer from "multer";

// Configure in-memory storage for PDF processing
const storage = multer.memoryStorage();

// File filter: Accept only PDF documents
const fileFilter = (req, file, cb) => {
  const isPdfMime = file.mimetype === "application/pdf";
  const isPdfExtension = file.originalname.toLowerCase().endsWith(".pdf");

  if (isPdfMime || isPdfExtension) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file format. Only PDF files (.pdf) are allowed."), false);
  }
};

// Multer upload instance
export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter,
});

/**
 * Middleware wrapper to handle Multer upload errors cleanly
 */
export const uploadResumeMiddleware = (req, res, next) => {
  const singleUpload = upload.single("resume");

  singleUpload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          success: false,
          message: "File exceeds the 5MB size limit. Please upload a smaller PDF.",
        });
      }
      return res.status(400).json({
        success: false,
        message: `Upload error: ${err.message}`,
      });
    } else if (err) {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No resume file uploaded. Please upload a PDF file with the field name 'resume'.",
      });
    }

    next();
  });
};

