import React, { useState, useEffect } from "react";
import { Utensils, ConciergeBell } from "lucide-react";
import { mediaUrl } from "../api";
import { readBrand } from "./brandStore";
import "./brandSplash.css";

export default function BrandSplash({ qr, menu }) {
  const [cached] = useState(() => (menu ? null : readBrand(qr)));
  const brand = menu || cached;
  const url = qr ? mediaUrl(brand?.logoUrl) : null;
  const [failed, setFailed] = useState(null);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(timer);
  }, []);
  const Icon = qr ? ConciergeBell : Utensils;
  return (
    <div
      className="rv-start"
      role="status"
      aria-label={qr ? "Loading menu" : "Loading Restova"}
    >
      <div className="rv-start-content">
        {url && failed !== url ? (
          <img
            className="rv-start-image"
            alt={brand.restaurantName || "Restaurant"}
            src={url}
            width="88"
            height="88"
            referrerPolicy="no-referrer"
            onError={() => setFailed(url)}
          />
        ) : (
          <span className="rv-start-mark">
            <Icon size={40} strokeWidth={1.7} aria-hidden="true" />
          </span>
        )}
        {!qr && <strong>Restova</strong>}
        <div className="rv-start-line" aria-hidden="true" />
        {slow && (
          <button
            type="button"
            className="light"
            onClick={() => window.location.reload()}
          >
            Retry connection
          </button>
        )}
      </div>
    </div>
  );
}
