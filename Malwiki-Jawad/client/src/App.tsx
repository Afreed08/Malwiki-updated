// client/src/App.tsx
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import TargetCursor from "@/components/cyber/TargetCursor";
import { LoaderOverlay } from "@/loader/LoaderOverlay";
import Home from "@/pages/Home";
import MalwareIndex from "@/pages/MalwareIndex";
import MalwareProfile from "@/pages/MalwareProfile";
import Upload from "@/pages/Upload";
import NotFound from "@/pages/not-found";

// Import AuthProvider
import { AuthProvider } from "@/contexts/AuthContext";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/malware" component={MalwareIndex} />
      <Route path="/malware/:slug" component={MalwareProfile} />
      <Route path="/upload" component={Upload} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <LoaderOverlay />
          <TargetCursor spinDuration={2} hideDefaultCursor parallaxOn />
          <div className="min-h-screen flex flex-col bg-background w-full overflow-x-hidden">
            <Header />
            <main className="flex-1">
              <Router />
            </main>
            <Footer />
          </div>
          <Toaster />
          <SonnerToaster position="top-right" theme="dark" richColors />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;