import express from "express";
import {
  createContact,
  getContacts,
  getContactById,
  updateContact,
  deleteContact,
  toggleFavourite,
  getTags,
  getTrash,
  restoreContact,
  permanentDeleteContact,
} from "../controllers/contactController.js";
import {
  getShareStatus,
  createOrRegenerateShare,
  updateShareFields,
  revokeShare,
} from "../controllers/shareController.js";
import { protect } from "../middleware/authMiddleware.js";
import { contactValidation } from "../middleware/contactValidators.js";
import { handleValidation } from "../middleware/authValidators.js";
import { upload, uploadToCloudinary } from "../middleware/upload.js";

const router = express.Router();

router.use(protect);

router.get("/", getContacts);
router.get("/tags", getTags);
router.get("/trash", getTrash);
router.post("/", upload, contactValidation, handleValidation, uploadToCloudinary, createContact);
router.get("/:id", getContactById);
router.put("/:id", upload, contactValidation, handleValidation, uploadToCloudinary, updateContact);
router.delete("/:id", deleteContact);
router.patch("/:id/favourite", toggleFavourite);
router.patch("/:id/restore", restoreContact);
router.delete("/:id/permanent", permanentDeleteContact);
router.get("/:id/share", getShareStatus);
router.post("/:id/share", createOrRegenerateShare);
router.patch("/:id/share", updateShareFields);
router.delete("/:id/share", revokeShare);
export default router;