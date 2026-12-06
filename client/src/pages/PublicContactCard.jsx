import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { Briefcase, Building2, Link2Off, Mail, Phone, ShieldAlert } from "lucide-react";
import { fetchPublicContact } from "../api/shares";

function PublicInfoRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 rounded-lg bg-primary-soft p-2 text-primary-dark">
        <Icon size={16} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <div className="break-words text-sm text-ink">{children}</div>
      </div>
    </div>
  );
}

export default function PublicContactCard() {
  const { token } = useParams();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["publicContact", token],
    queryFn: () => fetchPublicContact(token),
    retry: false,
  });

  const isRateLimited = error?.response?.status === 429;
  const contact = data?.contact;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-page px-4 py-10">
      <div className="w-full max-w-lg">
        {isLoading ? (
          <div className="space-y-4 rounded-2xl border border-line bg-card p-6 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 animate-pulse rounded-full bg-line/60" />
              <div className="flex-1 space-y-3">
                <div className="h-6 w-1/2 animate-pulse rounded-lg bg-line/60" />
                <div className="h-4 w-1/3 animate-pulse rounded-lg bg-line/60" />
              </div>
            </div>
            <div className="h-12 animate-pulse rounded-xl bg-line/60" />
            <div className="h-12 animate-pulse rounded-xl bg-line/60" />
          </div>
        ) : isError || !contact ? (
          <div className="rounded-2xl border border-line bg-card px-6 py-14 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary-dark">
              {isRateLimited ? <ShieldAlert size={24} /> : <Link2Off size={24} />}
            </div>
            <h1 className="mt-4 font-serif text-xl font-semibold text-ink">
              {isRateLimited ? "Too many requests" : "Contact link unavailable"}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {isRateLimited
                ? "Please wait a few minutes before trying this link again."
                : "This share link may have been revoked, expired, or the contact is no longer available."}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-line bg-card shadow-sm">
            {/* Header */}
            <div className="flex flex-wrap items-center gap-4 p-6">
              {contact.photoUrl && (
                <img
                  src={contact.photoUrl}
                  alt={contact.name || "Shared contact"}
                  className="h-20 w-20 rounded-full object-cover"
                />
              )}
              {!contact.photoUrl && contact.name && (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-lavender text-3xl font-semibold text-accent">
                  {contact.name.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <h1 className="break-words font-serif text-2xl font-semibold text-ink">
                  {contact.name || "Shared Contact"}
                </h1>
                {(contact.designation || contact.company) && (
                  <p className="mt-1 text-sm text-muted">
                    {[contact.designation, contact.company].filter(Boolean).join(" at ")}
                  </p>
                )}
              </div>
            </div>

            {/* Publicly shared info */}
            {(contact.email || contact.phone || contact.company || contact.designation) && (
              <div className="grid gap-5 border-t border-line p-6 sm:grid-cols-2">
                {contact.email && (
                  <PublicInfoRow icon={Mail} label="Email">
                    <a
                      href={`mailto:${contact.email}`}
                      className="hover:text-primary-dark hover:underline"
                    >
                      {contact.email}
                    </a>
                  </PublicInfoRow>
                )}
                {contact.phone && (
                  <PublicInfoRow icon={Phone} label="Phone">
                    <a
                      href={`tel:${contact.phone}`}
                      className="hover:text-primary-dark hover:underline"
                    >
                      {contact.phone}
                    </a>
                  </PublicInfoRow>
                )}
                {contact.company && (
                  <PublicInfoRow icon={Building2} label="Company">
                    {contact.company}
                  </PublicInfoRow>
                )}
                {contact.designation && (
                  <PublicInfoRow icon={Briefcase} label="Designation">
                    {contact.designation}
                  </PublicInfoRow>
                )}
              </div>
            )}

            {/* Tags */}
            {Array.isArray(contact.tags) && contact.tags.length > 0 && (
              <div className="border-t border-line p-6">
                <p className="mb-2 text-xs font-medium text-muted">Tags</p>
                <div className="flex flex-wrap gap-1.5">
                  {contact.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary-dark"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <p className="mt-6 text-center text-xs text-muted">
          Shared via{" "}
          <Link to="/" className="font-medium text-primary-dark hover:underline">
            Connectly
          </Link>
        </p>
      </div>
    </div>
  );
}
