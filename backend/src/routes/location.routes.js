/**
 * @file location.routes.js
 * @description Routes for State & City CRUD operations.
 */

const express = require("express");
const router = express.Router();
const {
  getLocations,
  addState,
  updateState,
  deleteState,
  addCity,
  updateCity,
  deleteCity,
} = require("../controllers/location.controller");
const { protect, restrictTo } = require("../middleware/auth.middleware");

router.get("/", getLocations);

router.use(protect);
router.use(restrictTo("admin"));

// State routes
router.post("/states", addState);
router.put("/states/:id", updateState);
router.delete("/states/:id", deleteState);

// City routes
router.post("/cities", addCity);
router.put("/cities/:id", updateCity);
router.delete("/cities/:id", deleteCity);

module.exports = router;
