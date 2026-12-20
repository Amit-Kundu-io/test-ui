import React, { useState, useRef } from "react";
import { ImagePlus, ImageOff, ConciergeBell } from "lucide-react";
import { mediaUrl, useAction } from "../api";
import "./media.css";

export function RestaurantImage({ path, name, fallback }) {
  const [failed, setFailed] = useState("");
  const url = mediaUrl(path);
  if (!url || failed === url)
    return fallback || <ConciergeBell size={36} aria-label="Restaurant" />;
  return (
    <img
      className="restaurant-logo-image"
      src={url}
      alt={name || "Restaurant logo"}
      width="48"
      height="48"
      referrerPolicy="no-referrer"
      onError={() => setFailed(url)}
    />
  );
}
export function DishPhoto({ item }) {
  const [failed, setFailed] = useState("");
  const url = mediaUrl(item.imageUrl);
  if (!url || failed === url) return null;
  return (
    <img
      className="dish-photo"
      src={url}
      alt={item.name}
      width="112"
      height="88"
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(url)}
    />
  );
}

// A successful upload creates a draft URL. Only the parent form attaches it.
export function ImageUpload({ kind, imageUrl, call, onSaved, onBusy }) {
  const input = useRef(null);
  const { busy, error, run } = useAction();
  const [message, setMessage] = useState("");
  function choose(file) {
    if (!file) return;
    run(async () => {
      setMessage("");
      onBusy(true);
      try {
        if (
          !["image/jpeg", "image/png"].includes(file.type) ||
          !file.size ||
          file.size > 2097152
        )
          throw new Error("Choose a JPEG or PNG up to 2 MB.");
        const { imageUrl: url } = await call(
          "/staff/media/upload?kind=" + kind,
          "POST",
          file,
        );
        if (!mediaUrl(url))
          throw new Error("The upload returned an invalid image URL.");
        onSaved(url);
        setMessage("Uploaded. Save this form to attach the image.");
      } finally {
        if (input.current) input.current.value = "";
        onBusy(false);
      }
    });
  }
  return (
    <div className="restova-media-editor">
      {imageUrl ? (
        <DishPhoto
          item={{
            imageUrl,
            name: kind === "LOGO" ? "Restaurant logo" : "Dish preview",
          }}
        />
      ) : (
        <ImageOff size={24} />
      )}
      <div className="grow">
        <label>
          {kind === "LOGO" ? "Restaurant logo URL" : "Dish image URL"}
          <input
            type="text"
            maxLength={1024}
            placeholder="Paste a permanent HTTPS URL"
            value={imageUrl || ""}
            disabled={busy}
            onChange={(e) => {
              setMessage("");
              onSaved(e.target.value);
            }}
          />
        </label>
        <input
          hidden
          type="file"
          ref={input}
          accept="image/jpeg,image/png"
          onChange={(e) => choose(e.target.files?.[0])}
        />
        <button
          type="button"
          className="light"
          disabled={busy}
          onClick={() => input.current.click()}
        >
          <ImagePlus size={16} />
          {busy ? "Uploading…" : "Upload photo"}
        </button>
        {imageUrl && (
          <button
            type="button"
            className="light"
            disabled={busy}
            onClick={() => {
              onSaved("");
              setMessage("");
            }}
          >
            Remove
          </button>
        )}
        <small>JPEG or PNG · 2 MB · maximum 2048 px per side</small>
        {message && <small role="status">{message}</small>}
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  );
}
