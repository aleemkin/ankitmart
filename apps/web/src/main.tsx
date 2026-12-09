import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/montserrat";
import "@fontsource-variable/fraunces";
import "./index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Brand } from "@/components/brand.tsx";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");

createRoot(root).render(
  <StrictMode>
    <Brand tone="dark" />
  </StrictMode>,
);
