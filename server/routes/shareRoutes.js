import express from "express";
import { getPublicContact } from "../controllers/shareController.js";
import { publicShareLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

router.get("/:token", publicShareLimiter, getPublicContact);

export default router;
