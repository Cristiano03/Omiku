import { StrictMode, useCallback, useState } from "react";
import { createRoot } from "react-dom/client";
import { AnimatePresence, MotionConfig } from "motion/react";
import { RouterProvider } from "react-router";
import { router } from "./app/routes";
import { ToastProvider } from "./components/feedback/Toast";
import { Splash } from "./features/onboarding/Splash";
import "./design/tokens.css";
import "./design/global.css";

function App() {
  const [splash, setSplash] = useState(true);
  const done = useCallback(() => setSplash(false), []);
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
      <ToastProvider />
      <AnimatePresence>{splash && <Splash key="splash" onDone={done} />}</AnimatePresence>
    </MotionConfig>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
