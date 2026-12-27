import { Button } from "@/components/ui/button";
import { Panel } from "@/components/game/bits";
import { CardArt } from "@/components/game/card-art";
import { WorkerPortrait } from "@/components/game/portrait";
import { cardById } from "@/lib/game/ring-cards";
import { venueBg } from "@/lib/game/show-night";
import { formatMoney } from "@/lib/game/booking";
import type { StarNight, Wrestler } from "@/lib/game/types";
import { useGameStore } from "@/store/game-store";

const STEP_LABEL: Record<StarNight["step"], string> = {
  drive: "The drive",
  building: "The building",
  locker: "Locker room",
  gorilla: "Gorilla",
  merch: "Merch table",
  payout: "The envelope",
  cards: "The bag",
};

function VenueScene({ night }: { night: StarNight }) {
  return (
    <div className="venue-scene" style={{ backgroundImage: `linear-gradient(180deg, rgba(12,11,10,0.05), rgba(12,11,10,0.55)), url(${venueBg(night.venue, night.step)})` }}>
      <svg viewBox="0 0 320 120" className="venue-mark" aria-hidden>
        {night.venue === "hall" ? (
          <>
            <rect x="36" y="38" width="248" height="62" fill="#2a241c" stroke="#d1b06a" strokeWidth="2" />
            <polygon points="28,40 160,12 292,40" fill="#3a2a22" stroke="#c45c4a" strokeWidth="2" />
            <rect x="146" y="62" width="28" height="38" fill="#14110e" />
          </>
        ) : null}
        {night.venue === "armory" ? (
          <>
            <rect x="28" y="28" width="264" height="74" fill="#241e18" stroke="#8d3a32" strokeWidth="3" />
            <rect x="48" y="48" width="36" height="54" fill="#14110e" />
            <rect x="236" y="48" width="36" height="54" fill="#14110e" />
            <rect x="132" y="58" width="56" height="44" fill="#1a1612" stroke="#d1b06a" />
          </>
        ) : null}
        {night.venue === "rec" ? (
          <>
            <rect x="40" y="34" width="240" height="68" rx="4" fill="#1c2420" stroke="#efece6" strokeWidth="2" />
            <circle cx="160" cy="68" r="18" fill="none" stroke="#d1b06a" strokeWidth="2" />
            <rect x="70" y="52" width="22" height="32" fill="#14110e" />
            <rect x="228" y="52" width="22" height="32" fill="#14110e" />
          </>
        ) : null}
        {night.venue === "gym" || night.venue === "studio" ? (
          <>
            <rect x="48" y="30" width="224" height="72" fill="#1a1612" stroke="#d1b06a" strokeWidth="2" />
            <rect x="78" y="48" width="164" height="40" fill="none" stroke="#8d3a32" strokeWidth="3" />
          </>
        ) : null}
      </svg>
      <p className="venue-caption">{night.hall}</p>
    </div>
  );
}

export function ShowNight({ you, opp }: { you: Wrestler; opp: Wrestler | null }) {
  const night = useGameStore((s) => s.star?.night ?? null);
  const booking = useGameStore((s) => s.star?.booking ?? null);
  const money = useGameStore((s) => s.money);
  const step = useGameStore((s) => s.starNight);
  const ring = useGameStore((s) => s.starRing);
  const mic = useGameStore((s) => s.starPromo);
  const take = useGameStore((s) => s.starTakeCard);
  const pass = useGameStore((s) => s.starPass);
  const refuse = useGameStore((s) => s.starWork);
  const beat = useGameStore((s) => s.star?.beat ?? null);
  if (!night) return null;
  const talking = booking?.kind === "promo" || booking?.ask === "talk";
  const bill = night.gas + night.food;

  return (
    <div className="space-y-3">
      <p className="text-xs uppercase tracking-widest text-subtle">
        {STEP_LABEL[night.step]} · {night.town}
      </p>
      <VenueScene night={night} />

      {night.step === "drive" ? (
        <Panel>
          <h2 className="poster text-xl">Drive to {night.town}</h2>
          <p className="mt-2 text-sm text-fg">
            {night.miles} miles. {night.hall}. Gas {night.gas ? formatMoney(night.gas) : "covered"}. Food {formatMoney(night.food)}.
          </p>
          <p className="mt-2 text-sm text-muted">You have {formatMoney(money)}. The body pays for the miles too.</p>
          <Button className="poster mt-3 w-full tracking-widest" onClick={step} disabled={money < bill}>
            {money < bill ? "Can't cover the drive" : "Hit the road"}
          </Button>
          {money < bill ? (
            <Button variant="ghost" className="mt-2 w-full" onClick={pass}>
              Stay home
            </Button>
          ) : null}
        </Panel>
      ) : null}

      {night.step === "building" ? (
        <Panel>
          <h2 className="poster text-xl">{night.hall}</h2>
          <p className="mt-2 text-sm text-fg">You made the building. Shirts in the bag. The table goes up before the doors.</p>
          <Button className="poster mt-3 w-full tracking-widest" onClick={step}>
            Set the table
          </Button>
        </Panel>
      ) : null}

      {night.step === "locker" ? (
        <Panel>
          <h2 className="poster text-xl">The sheet is on the wall</h2>
          <p className="mt-2 text-sm text-fg">
            {booking?.showName ?? "Tonight"} · {booking?.minutes ?? 0} minutes
            {opp ? ` · ${opp.ringName}` : ""}
          </p>
          <p className="mt-2 text-sm text-muted">{night.talkWho}: {night.talkLine}</p>
          {beat ? <p className="mt-2 text-sm text-warn">Something is waiting in the back. Handle it before the curtain.</p> : null}
          <Button className="poster mt-3 w-full tracking-widest" onClick={step} disabled={Boolean(beat)}>
            Go to gorilla
          </Button>
        </Panel>
      ) : null}

      {night.step === "gorilla" ? (
        <Panel>
          <div className="flex items-start gap-3">
            {opp ? <WorkerPortrait wrestler={opp} size={48} /> : null}
            <div>
              <h2 className="poster text-xl">Curtain</h2>
              <p className="mt-2 text-sm text-fg">
                {talking ? "The mic is next." : "The finish is already called."} {you.ringName}, you're up.
              </p>
            </div>
          </div>
          <Button className="poster mt-3 w-full tracking-widest" onClick={talking ? mic : ring}>
            {talking ? "Hit the curtain" : "Ring the bell"}
          </Button>
          {talking ? (
            <Button variant="ghost" className="mt-2 w-full" onClick={() => refuse("refuse", null)}>
              Refuse the mic
            </Button>
          ) : null}
        </Panel>
      ) : null}

      {night.step === "merch" ? (
        <Panel>
          <h2 className="poster text-xl">Back at the table</h2>
          <p className="mt-2 text-sm text-fg">
            {night.shirts ? `${night.shirts} shirts. ${formatMoney(night.merch)}.` : "Nobody stopped at the table."}
          </p>
          <p className="mt-2 text-sm text-muted">The match is what sells the shirt. A quiet night sells almost nothing.</p>
          <Button className="poster mt-3 w-full tracking-widest" onClick={step}>
            Count the table
          </Button>
        </Panel>
      ) : null}

      {night.step === "payout" ? (
        <Panel>
          <h2 className="poster text-xl">Payday</h2>
          <p className="mt-2 text-sm text-fg">Booking {night.payday ? formatMoney(night.payday) : "gym rates"}.</p>
          <p className="mt-1 text-sm text-muted">
            Drive {formatMoney(night.gas + night.food)}. Merch {formatMoney(night.merch)}.
            {night.shorted ? ` The promoter shorted ${formatMoney(night.shorted)}.` : ""}
          </p>
          <Button className="poster mt-3 w-full tracking-widest" onClick={step}>
            {night.cardOffer.length ? "See what you learned" : "Hear the notes"}
          </Button>
        </Panel>
      ) : null}

      {night.step === "cards" ? (
        <div className="space-y-2">
          <Panel>
            <h2 className="poster text-xl">One card for the bag</h2>
            <p className="mt-2 text-sm text-muted">Take one, or leave it. A thinner deck brings the signature back around.</p>
          </Panel>
          <div className="grid gap-2">
            {night.cardOffer.map((id) => {
              const card = cardById(id);
              if (!card) return null;
              return (
                <button key={id} type="button" className="night-card" onClick={() => take(id)}>
                  <CardArt cardKey={id} className="hand-art" />
                  <span>
                    <span className="poster block text-lg leading-none">{card.title}</span>
                    <span className="mt-1 block text-sm text-muted">{card.blurb}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <Button variant="ghost" className="w-full" onClick={() => take(null)}>
            Leave it
          </Button>
        </div>
      ) : null}
    </div>
  );
}
