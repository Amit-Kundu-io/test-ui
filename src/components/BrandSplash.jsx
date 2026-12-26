import React, { useState, useEffect } from "react";
import { BrandLogo } from "./BrandLogo";
import { readBrand } from "./brandStore";
import "./brandSplash.css";

export default function BrandSplash({ qr, menu }) {
  const [cached] = useState(() => (menu ? null : readBrand(qr)));
  const brand = menu || cached;
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className="rv-start"
      role="status"
      aria-label={qr ? "Loading menu" : "Loading Beloxresto"}
    >
      <div className="rv-start-content">
        {(!qr || brand) && (
          <BrandLogo
            className="rv-start-image"
            path={brand?.logoUrl}
            name={brand?.restaurantName}
            size={88}
          />
        )}
        {!qr && <strong>Beloxresto</strong>}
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
