import rateLimit from "express-rate-limit";

export const publicShareLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: Number(process.env.PUBLIC_SHARE_RATE_LIMIT) || 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
});
