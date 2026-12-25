import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { MotionConfig } from "framer-motion";
import App from "./App";
import { AuthProvider } from "./lib/auth";
import { ThemeProvider, useTheme } from "./lib/theme";
import { initAnalytics } from "./lib/analytics";
import "./i18n";
import "./index.css";

initAnalytics();

const client = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15000,
      refetchOnWindowFocus: false,
      retry: (count, e) => count < 2 && !(e?.response?.status < 500),
    },
  },
});

function ThemedApp() {
  const { resolved } = useTheme();
  return (
    <MotionConfig reducedMotion="user">
      <App />
      <Toaster position="top-right" theme={resolved} toastOptions={{ className: "!rounded-card !text-sm !font-sans" }} closeButton richColors />
    </MotionConfig>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <BrowserRouter>
          <AuthProvider>
            <ThemedApp />
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);
