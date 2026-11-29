import { useEffect, useRef, useState } from "react";

export type CameraState = "starting" | "on" | "blocked" | "missing";

/** Back camera into a <video>. Stops when the screen closes. Torch where the phone supports it. */
export function useCamera() {
  const [attempt, setAttempt] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<CameraState>(() => ("mediaDevices" in navigator ? "starting" : "missing"));
  const [track, setTrack] = useState<MediaStreamTrack | null>(null);
  const [torch, setTorch] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let alive = true;
    if (!("mediaDevices" in navigator)) return; // no camera API (old browser or not HTTPS)
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then((s) => {
        if (!alive) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        setTrack(s.getVideoTracks()[0]);
        if (video.current) {
          video.current.srcObject = s;
          void video.current.play().catch(() => undefined);
        }
        setState("on");
      })
      .catch((e: DOMException) => setState(e.name === "NotAllowedError" || e.name === "SecurityError" ? "blocked" : "missing"));
    return () => {
      alive = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [attempt]);

  const canTorch = !!(track?.getCapabilities?.() as { torch?: boolean } | undefined)?.torch;
  const toggleTorch = async () => {
    try {
      await track?.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch {
      // not supported on this phone: the button does nothing
    }
  };
  const retry = () => {
    setState("starting");
    setAttempt((a) => a + 1);
  };
  return { video, state, canTorch, torch, toggleTorch, retry };
}
