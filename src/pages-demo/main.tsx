import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/app/globals.css";
import { DemoApp } from "./DemoApp";
import { installDemoFetchInterceptor } from "./demo-store";

installDemoFetchInterceptor();

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <DemoApp />
    </StrictMode>
  );
}
