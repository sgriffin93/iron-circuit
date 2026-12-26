import { useState } from "react";
import { WorkerPortrait } from "@/components/game/portrait";
import { PHASE_LABEL, ROLE_LABEL, posterUrl, studioUrl } from "@/lib/game/hollywood";
import type { MediaCredit, MediaProject, Studio, Wrestler } from "@/lib/game/types";
import { cn } from "@/lib/utils";

export function MediaPoster({
  project,
  studio,
  credits,
  wrestlers,
  size = "md",
  quiet = false,
  className,
}: {
  project: MediaProject;
  studio?: Studio;
  credits?: MediaCredit[];
  wrestlers?: Record<string, Wrestler>;
  size?: "sm" | "md" | "lg";
  quiet?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const billed = (credits ?? [])
    .filter((c) => c.status !== "declined" && c.status !== "dropped")
    .slice(0, 2)
    .map((c) => ({ credit: c, w: wrestlers?.[c.wrestlerId] }))
    .filter((row): row is { credit: MediaCredit; w: Wrestler } => Boolean(row.w));

  return (
    <figure className={cn("media-poster", `media-poster-${size}`, quiet && "media-poster-quiet", className)}>
      {failed ? (
        <span className="media-poster-fallback">
          {studio ? <span>{studio.shortName}</span> : null}
          <strong>{project.title}</strong>
        </span>
      ) : (
        <img className="media-poster-art" src={posterUrl(project.posterId)} alt="" onError={() => setFailed(true)} />
      )}
      {quiet ? null : (
        <figcaption className="media-poster-copy">
          {studio ? (
            <span className="media-poster-studio">
              <img src={studioUrl(studio.id)} alt="" />
              {studio.shortName}
            </span>
          ) : null}
          <span className="media-poster-title">{project.title}</span>
          <span className="media-poster-meta">
            {PHASE_LABEL[project.phase]}
            {project.rating ? ` · ${project.rating}` : ""}
          </span>
        </figcaption>
      )}
      {!quiet && billed.length ? (
        <div className="media-poster-billed">
          {billed.map(({ credit, w }) => (
            <span key={credit.id} className="media-poster-cast">
              <WorkerPortrait wrestler={w} size={size === "lg" ? 40 : 32} />
              <span>
                <strong>{w.ringName}</strong>
                <em>
                  {ROLE_LABEL[credit.role]} · {credit.billed}
                </em>
              </span>
            </span>
          ))}
        </div>
      ) : null}
    </figure>
  );
}
