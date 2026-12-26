import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type Phase = "idle" | "packing" | "ready" | "failed";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function pageUrls() {
  const urls = new Set<string>(["/"]);
  for (const el of document.querySelectorAll("script[src], link[href]")) {
    const raw = el.getAttribute("src") || el.getAttribute("href");
    if (!raw || raw.startsWith("data:")) continue;
    try {
      const url = new URL(raw, location.href);
      if (url.origin !== location.origin) continue;
      if (url.pathname === "/sw.js") continue;
      urls.add(url.pathname + url.search);
    } catch {
      /* ignore a bad href */
    }
  }
  return [...urls];
}

function useRoadPack() {
  const supported = typeof navigator !== "undefined" && "serviceWorker" in navigator;
  const [phase, setPhase] = useState<Phase>("idle");
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (!supported) return;
    let drop = false;
    void navigator.serviceWorker.register("/sw.js").catch(() => {
      if (!drop) setPhase("failed");
    });
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; done?: number; total?: number } | null;
      if (!data) return;
      if (data.type === "PACK_PROGRESS" || data.type === "PACK_DONE") {
        setDone(data.done ?? 0);
        setTotal(data.total ?? 0);
      }
      if (data.type === "PACK_DONE") setPhase("ready");
    };
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => {
      drop = true;
      navigator.serviceWorker.removeEventListener("message", onMessage);
      window.removeEventListener("beforeinstallprompt", onPrompt);
    };
  }, [supported]);

  async function pack() {
    if (phase === "packing") return;
    if (!supported) {
      setPhase("failed");
      return;
    }
    setPhase("packing");
    setDone(0);
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const worker = reg.active ?? navigator.serviceWorker.controller;
      if (!worker) throw new Error("no worker");
      const manifest = (await fetch("/offline-assets.json").then((res) => {
        if (!res.ok) throw new Error("manifest");
        return res.json();
      })) as string[];
      const urls = [...new Set([...pageUrls(), ...manifest])];
      setTotal(urls.length);
      worker.postMessage({ type: "PACK", urls });
    } catch {
      setPhase("failed");
    }
  }

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    setInstallEvent(null);
  }

  const label =
    phase === "packing"
      ? `Packing ${done}${total ? ` of ${total}` : ""}`
      : phase === "ready"
        ? "Packed"
        : "Pack for the road";

  const hint =
    phase === "failed"
      ? "Didn't take. Stay on a signal and tap again."
      : phase === "ready"
        ? installEvent
          ? "Add it to the home screen, then use that icon."
          : "Chrome menu, Install app. Use that icon offline."
        : "Saves the book on this phone.";

  return { phase, label, hint, pack, install, installEvent, supported };
}

export function OfflinePack() {
  const road = useRoadPack();
  return (
    <>
      <Button
        size="lg"
        variant="outline"
        className="poster tracking-widest"
        disabled={road.phase === "packing"}
        onClick={() => void road.pack()}
      >
        {road.label}
      </Button>
      {road.installEvent ? (
        <Button size="lg" variant="primary" className="poster tracking-widest" onClick={() => void road.install()}>
          Add to home screen
        </Button>
      ) : null}
      <p className="max-w-sm text-xs text-subtle">{road.hint}</p>
    </>
  );
}

export function RoadPackDesk() {
  const road = useRoadPack();
  return (
    <button type="button" className="hq-btn" disabled={road.phase === "packing"} onClick={() => void road.pack()}>
      <span className="poster text-base leading-none">{road.label}</span>
      <span className="hq-btn-hint">{road.hint}</span>
    </button>
  );
}
