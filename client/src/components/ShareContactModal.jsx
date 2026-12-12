import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeCanvas } from "qrcode.react";
import { Check, Copy, Download, Link2Off, QrCode, RefreshCw, ShieldAlert, X } from "lucide-react";
import {
  createOrRegenerateShare,
  getContactShare,
  revokeShare,
  updateShareFields,
} from "../api/shares";

const FIELD_OPTIONS = [
  { key: "name", label: "Name" },
  { key: "photoUrl", label: "Profile Photo" },
  { key: "company", label: "Company" },
  { key: "designation", label: "Designation" },
  { key: "tags", label: "Tags" },
  { key: "email", label: "Email", privateDefault: true },
  { key: "phone", label: "Phone", privateDefault: true },
];

const DEFAULT_FIELDS = {
  name: true,
  photoUrl: true,
  company: true,
  designation: true,
  tags: false,
  email: false,
  phone: false,
};

export default function ShareContactModal({ contact, isOpen, onClose }) {
  const queryClient = useQueryClient();
  const qrRef = useRef(null);
  const storageKey = `connectly_share_token_${contact._id}`;

  const [fieldDraft, setFieldDraft] = useState(null);
  const [rawToken, setRawToken] = useState(() => sessionStorage.getItem(storageKey) || "");
  const [copied, setCopied] = useState(false);

  const { data: shareStatus, isLoading } = useQuery({
    queryKey: ["contactShare", contact._id],
    queryFn: () => getContactShare(contact._id),
    enabled: isOpen,
  });

  const visibleFields = fieldDraft ?? shareStatus?.visibleFields ?? DEFAULT_FIELDS;

  const createMutation = useMutation({
    mutationFn: () => createOrRegenerateShare(contact._id, visibleFields),
    onSuccess: (data) => {
      if (data.token) {
        sessionStorage.setItem(storageKey, data.token);
        setRawToken(data.token);
      }
      setFieldDraft(null);
      queryClient.setQueryData(["contactShare", contact._id], {
        isActive: true,
        visibleFields: data.visibleFields,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      });
    },
  });

  const updateFieldsMutation = useMutation({
    mutationFn: (nextFields) => updateShareFields(contact._id, nextFields),
    onSuccess: (data) => {
      setFieldDraft(null);
      queryClient.setQueryData(["contactShare", contact._id], data);
    },
  });

  const revokeMutation = useMutation({
    mutationFn: () => revokeShare(contact._id),
    onSuccess: () => {
      sessionStorage.removeItem(storageKey);
      setRawToken("");
      setFieldDraft(null);
      queryClient.setQueryData(["contactShare", contact._id], {
        isActive: false,
        visibleFields: DEFAULT_FIELDS,
      });
    },
  });

  if (!isOpen) return null;

  const isActive = Boolean(shareStatus?.isActive);
  const activeToken = isActive ? rawToken : "";
  const shareUrl = activeToken ? `${window.location.origin}/share/${activeToken}` : "";

  const handleFieldToggle = (key) => {
    const nextFields = { ...visibleFields, [key]: !visibleFields[key] };
    setFieldDraft(nextFields);
    if (isActive) {
      updateFieldsMutation.mutate(nextFields);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = () => {
    const canvas = qrRef.current?.querySelector("canvas");
    if (!canvas) return;
    const pngUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    const slug = (contact.name || "contact").trim().toLowerCase().replace(/\s+/g, "-");
    link.href = pngUrl;
    link.download = `${slug}-qr.png`;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-card p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
              <QrCode size={20} className="text-primary" /> Share Contact
            </h2>
            <p className="mt-1 text-xs text-muted">
              Choose which fields of {contact.name} are visible on the public card.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="rounded-lg p-1.5 text-muted transition hover:bg-primary-soft hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        {isLoading ? (
          <div className="mt-6 space-y-3">
            <div className="h-24 animate-pulse rounded-xl bg-line/60" />
            <div className="h-12 animate-pulse rounded-xl bg-line/60" />
          </div>
        ) : (
          <>
            {/* Field visibility */}
            <div className="mt-5 rounded-xl border border-line bg-page/50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Publicly visible fields
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {FIELD_OPTIONS.map(({ key, label, privateDefault }) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink transition hover:border-primary/50"
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(visibleFields[key])}
                        onChange={() => handleFieldToggle(key)}
                        disabled={updateFieldsMutation.isPending}
                        className="h-4 w-4 rounded accent-primary"
                      />
                      <span>{label}</span>
                    </span>
                    {privateDefault && (
                      <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary-dark">
                        Private default
                      </span>
                    )}
                  </label>
                ))}
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
                <ShieldAlert size={14} className="shrink-0 text-primary" />
                Notes, follow-ups, reminders, and interactions are never shared.
              </p>
              {updateFieldsMutation.isError && (
                <p className="mt-2 text-xs text-red-600">Could not update visible fields.</p>
              )}
            </div>

            {/* Active link & QR section */}
            {isActive ? (
              <div className="mt-5 space-y-4">
                {shareUrl ? (
                  <div className="flex flex-col items-center rounded-xl border border-line bg-white p-5">
                    <div ref={qrRef} className="rounded-xl border border-line bg-white p-3">
                      <QRCodeCanvas value={shareUrl} size={176} includeMargin />
                    </div>
                    <div className="mt-4 flex w-full items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={shareUrl}
                        aria-label="Shareable URL"
                        className="min-w-0 flex-1 rounded-xl border border-line bg-page px-3 py-2 text-xs text-ink outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="flex shrink-0 items-center gap-1.5 rounded-xl bg-primary-soft px-3 py-2 text-xs font-semibold text-primary-dark transition hover:bg-primary hover:text-white"
                      >
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        {copied ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadQR}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2 text-xs font-semibold text-ink transition hover:bg-primary-soft"
                    >
                      <Download size={14} /> Download QR Code
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-line bg-page/40 p-4 text-center">
                    <p className="text-sm font-medium text-ink">An active share link exists</p>
                    <p className="mt-1 text-xs text-muted">
                      For security, the original link is only shown when created. Regenerate to get
                      a new URL and QR code (the previous link will stop working).
                    </p>
                  </div>
                )}

                {(createMutation.isError || revokeMutation.isError) && (
                  <p className="text-xs text-red-600">
                    Something went wrong. Please try again.
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => revokeMutation.mutate()}
                    disabled={revokeMutation.isPending}
                    className="flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                  >
                    <Link2Off size={16} />
                    {revokeMutation.isPending ? "Revoking..." : "Revoke Link"}
                  </button>
                  <button
                    type="button"
                    onClick={() => createMutation.mutate()}
                    disabled={createMutation.isPending}
                    className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
                  >
                    <RefreshCw size={16} />
                    {createMutation.isPending ? "Generating..." : "Regenerate Link"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5">
                {createMutation.isError && (
                  <p className="mb-3 text-xs text-red-600">
                    Could not generate share link. Please try again.
                  </p>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl px-4 py-2.5 text-sm font-medium text-ink hover:bg-primary-soft"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => createMutation.mutate()}
                    disabled={createMutation.isPending}
                    className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
                  >
                    <QrCode size={16} />
                    {createMutation.isPending ? "Generating..." : "Generate Share Link & QR"}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
