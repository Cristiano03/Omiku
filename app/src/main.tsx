import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import { RouterProvider } from "react-router";
import { router } from "./app/routes";
import { ToastProvider } from "./components/feedback/Toast";
import "./design/tokens.css";
import "./design/global.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
      <ToastProvider />
    </MotionConfig>
  </StrictMode>,
);
