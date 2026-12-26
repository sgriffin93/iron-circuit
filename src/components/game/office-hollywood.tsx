import { Button } from "@/components/ui/button";
import { Panel } from "@/components/game/bits";
import { Money } from "@/components/game/office-bits";
import { MediaPoster } from "@/components/game/media-poster";
import { WorkerPortrait } from "@/components/game/portrait";
import { companyOf } from "@/lib/game/booking";
import {
  PHASE_LABEL,
  PROJECT_KIND_LABEL,
  ROLE_LABEL,
  STUDIO_KIND_LABEL,
  creditsOf,
  daysLineMedia,
  filmingCredits,
  mediaLine,
  openOffersOf,
  projectsOf,
  studioUrl,
  studiosOf,
  worldFilming,
} from "@/lib/game/hollywood";
import { useGameStore } from "@/store/game-store";

export function HollywoodBoard() {
  const save = useGameStore();
  const promo = companyOf(save);
  const offers = openOffersOf(save);
  const shooting = filmingCredits(save);
  const slate = projectsOf(save)
    .filter((p) => p.phase !== "wrapped")
    .sort((a, b) => {
      const rank = (phase: string) =>
        phase === "filming" ? 0 : phase === "airing" || phase === "released" ? 1 : phase === "offer" || phase === "casting" ? 2 : 3;
      return rank(a.phase) - rank(b.phase) || b.prestige - a.prestige;
    });
  const studios = studiosOf(save);
  const town = worldFilming(save).filter((c) => c.promotionId !== promo.id);

  return (
    <div className="mt-4 space-y-4">
      <Panel className="blotter">
        <p className="text-xs uppercase tracking-widest text-subtle">External · pictures</p>
        <h3 className="poster text-2xl">Hollywood</h3>
        <p className="mt-1 text-sm text-muted">Offers for your wrestlers.</p>
      </Panel>

      {offers.length ? (
        <ul className="space-y-3">
          {offers.map((credit) => {
            const w = save.wrestlers[credit.wrestlerId];
            const project = save.mediaProjects[credit.projectId];
            const studio = project ? save.studios[project.studioId] : undefined;
            if (!w || !project) return null;
            return (
              <li key={credit.id}>
                <Panel>
                  <div className="flex gap-3">
                    <MediaPoster project={project} studio={studio} quiet className="media-poster-thumb" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs uppercase tracking-widest text-subtle">
                        {studio?.name ?? "A studio"} · {STUDIO_KIND_LABEL[studio?.kind ?? "indie"]}
                      </p>
                      <p className="poster text-xl leading-none">{project.title}</p>
                      <p className="mt-1 text-sm text-muted">
                        {w.ringName} as {credit.billed} · {ROLE_LABEL[credit.role]}
                      </p>
                      <p className="text-xs text-subtle">{project.logline}</p>
                      <p className="mt-1 text-xs text-muted">
                        Fee <Money n={credit.fee} /> to them · stipend <Money n={credit.stipend} /> to {promo.shortName} ·{" "}
                        {daysLineMedia(credit.offerDaysLeft)} to answer
                      </p>
                      <p className="mt-1 text-xs text-subtle">{credit.notes}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => save.approveMedia(credit.id)}>
                          Sign off
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => save.declineMedia(credit.id)}>
                          Pass
                        </Button>
                      </div>
                    </div>
                  </div>
                </Panel>
              </li>
            );
          })}
        </ul>
      ) : (
        <Panel>
          <p className="text-sm text-muted">No studio offers.</p>
        </Panel>
      )}

      {shooting.length ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Call sheet</p>
          <h3 className="poster text-2xl">On a picture</h3>
          <ul className="mt-3 space-y-3">
            {shooting.map((credit) => {
              const w = save.wrestlers[credit.wrestlerId];
              const project = save.mediaProjects[credit.projectId];
              if (!w || !project) return null;
              return (
                <li key={credit.id} className="flex gap-3 border-t border-border pt-3 first:border-0 first:pt-0">
                  <WorkerPortrait wrestler={w} size={44} />
                  <div className="min-w-0">
                    <p className="poster text-lg leading-none">{w.ringName}</p>
                    <p className="text-xs text-muted">
                      {project.title} · {ROLE_LABEL[credit.role]} as {credit.billed}
                    </p>
                    <p className="text-xs text-subtle">{mediaLine(w) || PHASE_LABEL[project.phase]}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}

      <div>
        <p className="text-xs uppercase tracking-widest text-subtle">The slate</p>
        <h3 className="poster mt-1 text-2xl">Pictures and television</h3>
        <ul className="media-slate mt-3">
          {slate.map((project) => {
            const studio = save.studios[project.studioId];
            const cast = creditsOf(save, project.id).filter((c) => c.status === "filming" || c.status === "done" || c.status === "approved");
            return (
              <li key={project.id}>
                <MediaPoster project={project} studio={studio} credits={cast} wrestlers={save.wrestlers} />
                <p className="mt-2 poster text-base leading-none">{project.title}</p>
                <p className="text-xs text-muted">
                  {studio?.shortName} · {PROJECT_KIND_LABEL[project.kind]} · {PHASE_LABEL[project.phase]}
                  {project.rating ? ` · ${project.rating}` : ""}
                </p>
                <p className="text-xs text-subtle">{project.logline}</p>
              </li>
            );
          })}
        </ul>
      </div>

      {town.length ? (
        <Panel>
          <p className="text-xs uppercase tracking-widest text-subtle">Around town</p>
          <h3 className="poster text-2xl">Other offices sent people</h3>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {town.slice(0, 8).map((c) => {
              const w = save.wrestlers[c.wrestlerId];
              const p = save.mediaProjects[c.projectId];
              const home = c.promotionId ? save.promotions[c.promotionId] : null;
              if (!w || !p) return null;
              return (
                <li key={c.id}>
                  {home?.shortName ?? "Unsigned"} sent {w.ringName} to {p.title} · {ROLE_LABEL[c.role]}
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}

      <Panel>
        <p className="text-xs uppercase tracking-widest text-subtle">Studios</p>
        <h3 className="poster text-2xl">Who's calling</h3>
        <ul className="studio-row mt-3">
          {studios.map((st) => (
            <li key={st.id} className="studio-chip">
              <img src={studioUrl(st.id)} alt="" />
              <span>
                <strong>{st.name}</strong>
                <em>
                  {STUDIO_KIND_LABEL[st.kind]} · {st.city}
                </em>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
