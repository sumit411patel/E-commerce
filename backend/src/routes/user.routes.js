/**
 * @file user.routes.js
 * @description Admin User Management & Sales Person Management Routes.
 */

const express = require("express");
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  addSalesperson,
  updateUser,
  deleteUser,
  toggleUserBlockStatus,
  changeUserRole,
} = require("../controllers/user.controller");
const { protect, restrictTo } = require("../middleware/auth.middleware");

// All user management routes require Admin privileges
router.use(protect);
router.use(restrictTo("admin"));

router.route("/")
  .get(getAllUsers);

router.post("/salesperson", addSalesperson);

router.route("/:id")
  .get(getUserById)
  .put(updateUser)
  .delete(deleteUser);

router.patch("/:id/toggle-block", toggleUserBlockStatus);
router.patch("/:id/role", changeUserRole);

module.exports = router;
