import mongoose from "mongoose";

const visibleFieldsSchema = new mongoose.Schema(
  {
    name: { type: Boolean, default: true },
    photoUrl: { type: Boolean, default: true },
    company: { type: Boolean, default: true },
    designation: { type: Boolean, default: true },
    tags: { type: Boolean, default: false },
    email: { type: Boolean, default: false },
    phone: { type: Boolean, default: false },
  },
  { _id: false }
);

const contactShareSchema = new mongoose.Schema(
  {
    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contact",
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // Store only SHA-256 hash of the share token; never persist raw tokens
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    visibleFields: {
      type: visibleFieldsSchema,
      default: () => ({}),
    },
  },
  { timestamps: true }
);

contactShareSchema.index({ contactId: 1, isActive: 1 });

export default mongoose.model("ContactShare", contactShareSchema);
