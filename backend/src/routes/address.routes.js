/**
 * @file address.routes.js
 * @description Customer Address routes.
 */

const express = require("express");
const router = express.Router();
const {
  getAddresses,
  getAddressById,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} = require("../controllers/address.controller");
const { protect, restrictTo } = require("../middleware/auth.middleware");
const { addressValidation } = require("../validators/address.validator");

router.use(protect);
router.use(restrictTo("customer"));

router.route("/")
  .get(getAddresses)
  .post(addressValidation, addAddress);

router.route("/:id")
  .get(getAddressById)
  .put(addressValidation, updateAddress)
  .delete(deleteAddress);

router.patch("/:id/set-default", setDefaultAddress);

module.exports = router;
