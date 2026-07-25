const express = require("express");
const router = express.Router();
router.get("/status", (req, res) => res.json({ success: true, message: "Dashboard routes - Phase 11" }));
module.exports = router;
