/**
 * @file upload.middleware.js
 * @description Multer upload configuration for parsing multipart/form-data images.
 * Files are temporarily staged in memory or disk before being uploaded to Cloudinary.
 */

const multer = require("multer");
const path = require("path");
const AppError = require("../utils/AppError");

// Configure Disk Storage for temporary upload staging
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, "../../uploads"));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

// File Filter — allow only images
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new AppError(
        "Invalid file type! Only JPG, JPEG, PNG, WEBP, and GIF images are allowed.",
        400
      ),
      false
    );
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max file size per image
  },
});

module.exports = upload;
