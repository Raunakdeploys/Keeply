import { Routes, Route } from "react-router-dom";
import Home from "@/pages/Home.jsx";
import ErrorBoundary from "@/components/ErrorBoundary.jsx";
import { Toaster } from "@/components/ui/sonner.jsx";

export default function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/app" element={<Home initialView="purchases" />} />
      </Routes>
      <Toaster richColors />
    </ErrorBoundary>
  );
}
