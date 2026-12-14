import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";
import "@fontsource/caveat/700.css";
import "./pwa";

createRoot(document.getElementById("root")!).render(<HelmetProvider><App /></HelmetProvider>);
