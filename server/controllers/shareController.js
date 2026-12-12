import crypto from "crypto";
import mongoose from "mongoose";
import Contact from "../models/Contact.js";
import ContactShare from "../models/ContactShare.js";

const ALLOWED_FIELDS = ["name", "photoUrl", "company", "designation", "tags", "email", "phone"];

const DEFAULT_VISIBLE_FIELDS = {
  name: true,
  photoUrl: true,
  company: true,
  designation: true,
  tags: false,
  email: false,
  phone: false,
};

const generateShareToken = () => crypto.randomBytes(24).toString("base64url");
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const sanitizeVisibleFields = (input, base = DEFAULT_VISIBLE_FIELDS) => {
  const result = {};
  for (const field of ALLOWED_FIELDS) {
    if (input && typeof input === "object" && typeof input[field] === "boolean") {
      result[field] = input[field];
    } else {
      result[field] = Boolean(base[field]);
    }
  }
  return result;
};

const findOwnActiveContact = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: "Invalid contact id" });
    return null;
  }
  const contact = await Contact.findOne({
    _id: id,
    userId: req.user._id,
    isDeleted: { $ne: true },
  });
  if (!contact) {
    res.status(404).json({ message: "Contact not found" });
    return null;
  }
  return contact;
};

export const getShareStatus = async (req, res) => {
  try {
    const contact = await findOwnActiveContact(req, res);
    if (!contact) return;

    const share = await ContactShare.findOne({
      contactId: contact._id,
      userId: req.user._id,
      isActive: true,
    });

    if (!share) {
      return res.json({
        isActive: false,
        visibleFields: { ...DEFAULT_VISIBLE_FIELDS },
      });
    }

    res.json({
      isActive: true,
      visibleFields: sanitizeVisibleFields(share.visibleFields),
      createdAt: share.createdAt,
      updatedAt: share.updatedAt,
    });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch share settings" });
  }
};

export const createOrRegenerateShare = async (req, res) => {
  try {
    const contact = await findOwnActiveContact(req, res);
    if (!contact) return;

    const existing = await ContactShare.findOne({
      contactId: contact._id,
      userId: req.user._id,
      isActive: true,
    });

    const visibleFields = sanitizeVisibleFields(
      req.body?.visibleFields,
      existing ? existing.visibleFields : DEFAULT_VISIBLE_FIELDS
    );

    // Invalidate any previous active tokens for this contact
    await ContactShare.updateMany(
      { contactId: contact._id, isActive: true },
      { $set: { isActive: false } }
    );

    const rawToken = generateShareToken();
    const tokenHash = hashToken(rawToken);

    const share = await ContactShare.create({
      contactId: contact._id,
      userId: req.user._id,
      tokenHash,
      isActive: true,
      visibleFields,
    });

    // Return the raw token only at creation/regeneration time
    res.status(201).json({
      isActive: true,
      token: rawToken,
      visibleFields: sanitizeVisibleFields(share.visibleFields),
      createdAt: share.createdAt,
      updatedAt: share.updatedAt,
    });
  } catch (err) {
    res.status(500).json({ message: "Could not create share link" });
  }
};

export const updateShareFields = async (req, res) => {
  try {
    const contact = await findOwnActiveContact(req, res);
    if (!contact) return;

    const share = await ContactShare.findOne({
      contactId: contact._id,
      userId: req.user._id,
      isActive: true,
    });

    if (!share) {
      return res.status(404).json({ message: "No active share link found" });
    }

    share.visibleFields = sanitizeVisibleFields(req.body?.visibleFields, share.visibleFields);
    await share.save();

    res.json({
      isActive: true,
      visibleFields: sanitizeVisibleFields(share.visibleFields),
      createdAt: share.createdAt,
      updatedAt: share.updatedAt,
    });
  } catch (err) {
    res.status(500).json({ message: "Could not update share settings" });
  }
};

export const revokeShare = async (req, res) => {
  try {
    const contact = await findOwnActiveContact(req, res);
    if (!contact) return;

    await ContactShare.updateMany(
      { contactId: contact._id, userId: req.user._id, isActive: true },
      { $set: { isActive: false } }
    );

    res.json({ isActive: false, message: "Share link revoked" });
  } catch (err) {
    res.status(500).json({ message: "Could not revoke share link" });
  }
};

export const getPublicContact = async (req, res) => {
  try {
    const { token } = req.params;
    if (!token || !/^[A-Za-z0-9_-]{16,128}$/.test(token)) {
      return res.status(404).json({ message: "Share link not found or expired" });
    }

    const tokenHash = hashToken(token);
    const share = await ContactShare.findOne({ tokenHash, isActive: true });

    if (!share) {
      return res.status(404).json({ message: "Share link not found or expired" });
    }

    const contact = await Contact.findOne({
      _id: share.contactId,
      isDeleted: { $ne: true },
    }).select("name photoUrl company designation tags email phone");

    if (!contact) {
      return res.status(404).json({ message: "Share link not found or expired" });
    }

    const visibleFields = sanitizeVisibleFields(share.visibleFields);
    const publicContact = {};

    for (const field of ALLOWED_FIELDS) {
      if (visibleFields[field]) {
        publicContact[field] = contact[field] ?? (field === "tags" ? [] : "");
      }
    }

    res.json({
      contact: publicContact,
      visibleFields,
    });
  } catch (err) {
    res.status(500).json({ message: "Could not load shared contact" });
  }
};
