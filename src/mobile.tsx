import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AuthProvider } from "@/lib/auth/provider";
import { GameApp } from "@/components/game/game-app";
import "@/styles.css";

const root = document.getElementById("root");
if (!root) {
  throw new Error("IRON CIRCUIT needs a #root element.");
}

createRoot(root).render(
  <StrictMode>
    <AuthProvider>
      <GameApp />
    </AuthProvider>
  </StrictMode>,
);
