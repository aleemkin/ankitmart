import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/montserrat";
import "@fontsource-variable/fraunces";
import "./index.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { Toaster } from "@/components/ui/sonner.tsx";
import { router } from "./app/router.tsx";
import { queryClient } from "./lib/query.ts";
import { customerSession } from "./lib/session.ts";

// Restore the customer's login from its cookie, while the page starts.
void customerSession.restore();

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster position="top-center" richColors closeButton />
    </QueryClientProvider>
  </StrictMode>,
);
