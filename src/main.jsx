import BrandSplash from "./components/BrandSplash";
import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { cache } from "./api";
import "./style.css";
const Guest = lazy(() => import("./Guest"));
const Team = lazy(() => import("./Team"));
const qr = location.pathname.match(/^\/(?:(?:menu|q)\/)?([\w-]{43})\/?$/)?.[1];
createRoot(document.getElementById("root")).render(
  <QueryClientProvider client={cache}>
    <Suspense fallback={<BrandSplash qr={qr} />}>
      {qr ? (
        <Guest qr={qr} />
      ) : /^\/(menu|q)(\/|$)/.test(location.pathname) ? (
        <p>Invalid table link. Scan your QR again.</p>
      ) : (
        <Team />
      )}
    </Suspense>
  </QueryClientProvider>,
);
