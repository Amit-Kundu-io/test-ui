import React, { useEffect, useState } from "react";
import { mediaUrl } from "../api";

const defaultLogo = "/images/logo.png";

export function BrandLogo({ path, name, className, size = 48 }) {
  const url = mediaUrl(path);
  const [failed, setFailed] = useState(null);
  const custom = url && failed !== url;
  const src = custom ? url : defaultLogo;
  useEffect(() => {
    const icon = document.querySelector('link[rel="icon"]');
    if (icon) icon.href = src;
  }, [src]);
  return (
    <img
      className={className}
      width={size}
      height={size}
      data-default-logo={!custom || undefined}
      src={src}
      alt={custom ? name || "Restaurant" : "Beloxresto"}
      referrerPolicy="no-referrer"
      onError={custom ? () => setFailed(url) : undefined}
    />
  );
}
