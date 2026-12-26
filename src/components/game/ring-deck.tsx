import { Button } from "@/components/ui/button";
import { Panel } from "@/components/game/bits";
import { BASIC_MAX, BASIC_MIN, SIGNATURE_MAX, cardById, ownedCards, starterDeck, type RingCardDef } from "@/lib/game/ring-cards";
import { CARD_PACKS, packCost } from "@/lib/game/card-packs";
import { CardArt } from "@/components/game/card-art";
import type { RingDeck, Wrestler } from "@/lib/game/types";
import { useGameStore } from "@/store/game-store";

const KIND: Record<RingCardDef["kind"], string> = {
  attack: "Attack",
  showtime: "Showtime",
  defense: "Defense",
};

function label(card: RingCardDef, you: Wrestler) {
  if (card.id === "sig-named") return you.signatureMove?.trim() || you.signature || card.title;
  if (card.id === "fin-named") return you.finisherMove?.trim() || you.finisher || card.title;
  return card.title;
}

function CardRow({
  card,
  you,
  on,
  locked,
  onToggle,
}: {
  card: RingCardDef;
  you: Wrestler;
  on: boolean;
  locked?: boolean;
  onToggle: () => void;
}) {
  const fit = !card.styles || card.styles.includes(you.style) || you.style === "allrounder";
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={locked && !on}
      className={`flex w-full flex-col rounded-md border p-3 text-left ${on ? "border-belt bg-raised" : "border-border bg-surface"}`}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="flex items-center gap-2">
          <CardArt cardKey={card.id} className="h-9 w-14 shrink-0" />
          <span className="poster text-sm leading-tight text-fg">{label(card, you)}</span>
        </span>
        <span className="text-[10px] uppercase tracking-widest text-subtle">{on ? "In the deck" : "Bench"}</span>
      </span>
      <span className="mt-1 text-xs text-muted">{card.blurb}</span>
      <span className="mt-2 flex flex-wrap gap-1 text-[10px] uppercase tracking-wide text-muted">
        <span className="rounded-sm bg-inset px-1 py-0.5">{KIND[card.kind]}</span>
        {card.subtype !== "standard" ? <span className="rounded-sm bg-inset px-1 py-0.5">{card.subtype}</span> : null}
        {card.alignment && card.alignment !== "any" ? <span className="rounded-sm bg-inset px-1 py-0.5">{card.alignment}</span> : null}
        <span className="rounded-sm bg-inset px-1 py-0.5">{fit ? "Fits your style" : "Off style"}</span>
      </span>
    </button>
  );
}

export function RingDeckPanel({ you }: { you: Wrestler }) {
  const starDeck = useGameStore((s) => s.starDeck);
  const starOpenPack = useGameStore((s) => s.starOpenPack);
  const star = useGameStore((s) => s.star);
  const deck = you.ringDeck?.basic?.length ? you.ringDeck : starterDeck(you);
  const owned = ownedCards(you);
  const karma = star?.karma ?? 0;
  const credits = star?.credits ?? 0;

  function save(next: RingDeck) {
    starDeck(next);
  }

  function toggleBasic(id: string) {
    const on = deck.basic.includes(id);
    if (on && deck.basic.length <= BASIC_MIN) return;
    if (!on && deck.basic.length >= BASIC_MAX) return;
    save({ ...deck, basic: on ? deck.basic.filter((item) => item !== id) : [...deck.basic, id] });
  }

  function toggleSignature(id: string) {
    const on = deck.signatures.includes(id);
    if (!on && deck.signatures.length >= SIGNATURE_MAX) return;
    save({ ...deck, signatures: on ? deck.signatures.filter((item) => item !== id) : [...deck.signatures, id] });
  }

  return (
    <div className="space-y-4">
      <Panel>
        <p className="text-xs uppercase tracking-widest text-subtle">The collection</p>
        <p className="mt-2 text-sm text-fg">
          Live the Life matches shuffle this deck and draw a hand. Attacks, showtime, and defense. The booker still decides who goes over.
        </p>
        <p className="mt-2 text-sm text-muted">
          Basic {deck.basic.length}/{BASIC_MAX}. Signatures {deck.signatures.length}/{SIGNATURE_MAX}. One finisher. A finisher before the ring is ready is a near-fall.
        </p>
        <p className="mt-2 text-sm text-fg">Credits {credits}. Karma {karma}.</p>
        <p className="mt-1 text-sm text-muted">Credits come from following the sheet. Going into business for yourself spends karma, and a low karma makes packs cost more.</p>
      </Panel>
      <section className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-subtle">Card packs</p>
        {CARD_PACKS.map((pack) => {
          const cost = packCost(pack, karma);
          return (
            <div key={pack.id} className="rounded-md border border-border bg-surface p-3">
              <p className="poster text-sm">{pack.name}</p>
              <p className="mt-1 text-xs text-muted">{pack.blurb}</p>
              <Button className="mt-2" size="sm" disabled={credits < cost} onClick={() => starOpenPack(pack.id)}>
                Open for {cost} credits
              </Button>
            </div>
          );
        })}
        <p className="text-xs text-muted">Owned {owned.length}. Pulled cards stay in the collection even when they are on the bench.</p>
        {you.ownedCardIds?.slice(-3).map((id) => {
          const card = cardById(id);
          return card ? <p key={id} className="text-xs text-muted">Latest: {card.title}</p> : null;
        })}
      </section>
      <section className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-subtle">Basic deck</p>
        {owned
          .filter((card) => card.slot === "basic")
          .map((card) => (
            <CardRow
              key={card.id}
              card={card}
              you={you}
              on={deck.basic.includes(card.id)}
              locked={!deck.basic.includes(card.id) && deck.basic.length >= BASIC_MAX}
              onToggle={() => toggleBasic(card.id)}
            />
          ))}
      </section>
      <section className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-subtle">Signatures</p>
        {owned
          .filter((card) => card.slot === "signature")
          .map((card) => (
            <CardRow
              key={card.id}
              card={card}
              you={you}
              on={deck.signatures.includes(card.id)}
              locked={!deck.signatures.includes(card.id) && deck.signatures.length >= SIGNATURE_MAX}
              onToggle={() => toggleSignature(card.id)}
            />
          ))}
      </section>
      <section className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-subtle">Finisher</p>
        {owned
          .filter((card) => card.slot === "finisher")
          .map((card) => (
            <CardRow
              key={card.id}
              card={card}
              you={you}
              on={deck.finisher === card.id}
              onToggle={() => save({ ...deck, finisher: card.id })}
            />
          ))}
      </section>
      <Button variant="outline" onClick={() => save(starterDeck(you))}>
        Reset to the starter deck
      </Button>
    </div>
  );
}
