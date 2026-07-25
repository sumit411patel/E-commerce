/**
 * @file cloudinary.js
 * @description Cloudinary SDK configuration and upload/delete utility functions.
 */

const cloudinary = require("cloudinary").v2;
const fs = require("fs");

/**
 * Configure Cloudinary using environment credentials.
 */
const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  console.log("✅ Cloudinary configured.");
};

/**
 * Upload a local file to Cloudinary and automatically delete the local file afterward.
 * @param {string} localFilePath - Path to local file
 * @param {string} folder - Target Cloudinary folder (e.g. 'ecommerce/categories')
 * @returns {Promise<{public_id: string, url: string}>} Cloudinary image metadata
 */
const uploadToCloudinary = async (localFilePath, folder = "ecommerce/general") => {
  try {
    if (!localFilePath) return null;

    // Check if Cloudinary credentials are mock/placeholder
    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      process.env.CLOUDINARY_CLOUD_NAME === "your_cloud_name"
    ) {
      console.warn("⚠️ Cloudinary not configured with real API keys. Using mock Cloudinary image URL.");
      // Clean up local temp file
      if (fs.existsSync(localFilePath)) {
        fs.unlinkSync(localFilePath);
      }
      return {
        public_id: `mock_${Date.now()}`,
        url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop",
      };
    }

    const result = await cloudinary.uploader.upload(localFilePath, {
      folder,
      resource_type: "image",
    });

    // Remove local file after successful upload
    if (fs.existsSync(localFilePath)) {
      fs.unlinkSync(localFilePath);
    }

    return {
      public_id: result.public_id,
      url: result.secure_url,
    };
  } catch (error) {
    // Remove local file if upload fails
    if (fs.existsSync(localFilePath)) {
      fs.unlinkSync(localFilePath);
    }
    throw error;
  }
};

/**
 * Delete an image from Cloudinary by public_id.
 * @param {string} public_id - Cloudinary image public_id
 */
const deleteFromCloudinary = async (public_id) => {
  try {
    if (!public_id || public_id.startsWith("mock_")) return;

    if (
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_CLOUD_NAME !== "your_cloud_name"
    ) {
      await cloudinary.uploader.destroy(public_id);
    }
  } catch (error) {
    console.error(`❌ Failed to delete image from Cloudinary (${public_id}):`, error.message);
  }
};

module.exports = {
  cloudinary,
  configureCloudinary,
  uploadToCloudinary,
  deleteFromCloudinary,
};
