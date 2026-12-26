import { useState } from "react";
import { Button } from "@/components/ui/button";
import { GAME_VERSION, UPDATE_FEED, newerThan, type UpdateFeed } from "@/lib/game/version";

type Status = "idle" | "checking" | "current" | "newer" | "error";

export function UpdateCheck({ className }: { className?: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [feed, setFeed] = useState<UpdateFeed | null>(null);
  const [detail, setDetail] = useState("");

  async function check() {
    setStatus("checking");
    setDetail("");
    try {
      const res = await fetch(`${UPDATE_FEED}?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error("missing");
      const body = (await res.json()) as Partial<UpdateFeed>;
      if (!body.version || !body.apk) throw new Error("bad");
      const next = { version: body.version, notes: body.notes || "", apk: body.apk };
      setFeed(next);
      setStatus(newerThan(next.version, GAME_VERSION) ? "newer" : "current");
    } catch {
      setStatus("error");
      setDetail("Could not reach the update list.");
    }
  }

  return (
    <div className={className}>
      <p className="text-xs uppercase tracking-widest text-subtle">Version {GAME_VERSION}</p>
      <Button size="sm" variant="outline" className="mt-2" onClick={() => void check()} disabled={status === "checking"}>
        {status === "checking" ? "Checking" : "Check for updates"}
      </Button>
      {status === "current" ? <p className="mt-2 text-sm text-muted">This is the latest version.</p> : null}
      {status === "error" ? <p className="mt-2 text-sm text-muted">{detail}</p> : null}
      {status === "newer" && feed ? (
        <div className="mt-2 space-y-2">
          <p className="text-sm text-fg">Version {feed.version} is out.</p>
          {feed.notes ? <p className="text-sm text-muted">{feed.notes}</p> : null}
          <a className="inline-flex min-h-11 items-center text-sm text-fg underline" href={feed.apk}>
            Download the APK
          </a>
        </div>
      ) : null}
    </div>
  );
}
