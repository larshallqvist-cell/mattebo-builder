import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import Ak6 from "./pages/Ak6";
import Ak7 from "./pages/Ak7";
import Ak8 from "./pages/Ak8";
import Ak9 from "./pages/Ak9";
import Admin from "./pages/Admin";
import Braklabbet from "./pages/BraklabbetRoute";
import Tabelltest from "./pages/Tabelltest";
import Algebra from "./pages/Algebra";
import Procent from "./pages/Procent";
import Ekvationer from "./pages/Ekvationer";
import Koordinater from "./pages/Koordinater";
import Kistan from "./pages/Kistan";
import Geometrigymmet from "./pages/Geometrigymmet";
import Mangdtraning from "./pages/Mangdtraning";
import FemSnabba from "./pages/FemSnabba";
import Studio from "./pages/Studio";
import Uppgiftsfabriken from "./pages/Uppgiftsfabriken";
import Uppgifter from "./pages/Uppgifter";
import Sannolikhet from "./pages/Sannolikhet";
import Linjen from "./pages/Linjen";
import SankaSkepp from "./pages/SankaSkepp";
import HemligaTalet from "./pages/HemligaTalet";
import NotFound from "./pages/NotFound";
import LoginGate from "./components/LoginGate";
import RouteHead from "./components/RouteHead";
import ChalkDust from "./components/ChalkDust";
import SheetConfig from "./components/SheetConfig";
import YouTubeOverlay from "./components/YouTubeOverlay";
import PostLoginRedirect from "./components/PostLoginRedirect";
import StudentActivityTracker from "./components/StudentActivityTracker";
import OAuthConsent from "./pages/OAuthConsent";

const queryClient = new QueryClient();

const AnimatedRoutes = () => {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Index />} />
        <Route path="/ak6" element={<Ak6 />} />
        <Route path="/ak7" element={<Ak7 />} />
        <Route path="/ak8" element={<Ak8 />} />
        <Route path="/ak9" element={<Ak9 />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
        <Route path="/studio" element={<LoginGate><Studio /></LoginGate>} />
        <Route path="/uppgiftsfabriken" element={<LoginGate><Uppgiftsfabriken /></LoginGate>} />
        <Route path="/braklabbet" element={<LoginGate><Braklabbet /></LoginGate>} />
        <Route path="/tabelltestet" element={<LoginGate><Tabelltest /></LoginGate>} />
        <Route path="/algebra" element={<LoginGate><Algebra /></LoginGate>} />
        <Route path="/procent" element={<LoginGate><Procent /></LoginGate>} />
        <Route path="/ekvationer" element={<LoginGate><Ekvationer /></LoginGate>} />
        <Route path="/koordinater" element={<LoginGate><Koordinater /></LoginGate>} />
        <Route path="/sankaskepp" element={<LoginGate><SankaSkepp /></LoginGate>} />
        <Route path="/kistan" element={<LoginGate><Kistan /></LoginGate>} />
        <Route path="/geometrigymmet" element={<LoginGate><Geometrigymmet /></LoginGate>} />
        <Route path="/mangdtraning" element={<LoginGate><Mangdtraning /></LoginGate>} />
        <Route path="/femsnabba" element={<LoginGate><FemSnabba /></LoginGate>} />
        <Route path="/uppgifter" element={<LoginGate><Uppgifter /></LoginGate>} />
        <Route path="/sannolikhet" element={<LoginGate><Sannolikhet /></LoginGate>} />
        <Route path="/linjen" element={<LoginGate><Linjen /></LoginGate>} />
        <Route path="/labbet/hemliga-talet" element={<LoginGate><HemligaTalet /></LoginGate>} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <ChalkDust />
        <YouTubeOverlay />
        <BrowserRouter>
          <SheetConfig />
          <PostLoginRedirect />
          <StudentActivityTracker />
          <RouteHead />
          <AnimatedRoutes />
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
