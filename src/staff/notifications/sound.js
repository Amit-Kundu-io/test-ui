import { useState, useEffect } from "react";
let audio,
  last = 0;
export function chime() {
  try {
    if (audio?.state !== "running" || Date.now() - last < 900) return;
    last = Date.now();
    for (const [tone, offset] of [
      [660, 0],
      [880, 0.12],
    ]) {
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        t = audio.currentTime + offset;
      osc.frequency.value = tone;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.09, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.21);
    }
  } catch {}
}
export function useNotificationSound(key) {
  const name = "restova.chime." + key;
  const [enabled, set] = useState(() => {
    try {
      return localStorage.getItem(name) === "on";
    } catch {
      return false;
    }
  });
  const [error, report] = useState("");
  async function activate(test = false) {
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      await audio.resume();
      if (test) chime();
      report("");
    } catch {
      report("Sound unavailable. Allow audio for this site.");
    }
  }
  useEffect(() => {
    if (!enabled) return;
    const unlock = () => {
      if (audio?.state !== "running") void activate();
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [enabled]);
  function toggle(value) {
    set(value);
    report("");
    try {
      localStorage.setItem(name, value ? "on" : "off");
    } catch {}
    if (value) void activate(true);
  }
  return { enabled, toggle, error };
}
