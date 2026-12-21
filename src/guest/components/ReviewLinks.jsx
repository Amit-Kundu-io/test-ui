import React from "react";
import { Star, Camera, ExternalLink } from "lucide-react";

export default function ReviewLinks({ links, paid }) {
  if (!paid || !links?.enabled) return null;
  const actions = [
    [links.google, Star, "Review on Google"],
    [links.instagram, Camera, "Visit Instagram"],
    [links.other, ExternalLink, "Share feedback"],
  ].filter(([url]) => {
    if (!url) return false;
    try {
      const target = new URL(url);
      return (
        target.protocol === "https:" && !target.username && !target.password
      );
    } catch {
      return false;
    }
  });
  if (!actions.length) return null;
  return (
    <section className="guest-feedback" aria-label="Restaurant feedback">
      <h3>How was your visit?</h3>
      <p>Share your experience with the restaurant.</p>
      {actions.map(([url, Icon, label]) => (
        <a
          key={label}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          referrerPolicy="no-referrer"
        >
          <Icon size={18} aria-hidden="true" />
          {label}
          <small>{new URL(url).hostname}</small>
        </a>
      ))}
    </section>
  );
}
