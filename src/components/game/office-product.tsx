import { companyOf } from "@/lib/game/booking";
import {
  HABITS,
  HABIT_ORDER,
  PRODUCTS,
  PRODUCT_ORDER,
  gradeCard,
  habitOf,
  pencilExplain,
  productOf,
} from "@/lib/game/product";
import type { PencilMode } from "@/lib/game/types";
import { useGameStore } from "@/store/game-store";

const PENCIL: { id: PencilMode; label: string }[] = [
  { id: "booker", label: "Let them book" },
  { id: "clash", label: "Step in when it clashes" },
  { id: "owner", label: "Overwrite every card" },
];

export function ProductBoard() {
  const save = useGameStore();
  const promo = companyOf(save);
  const profile = productOf(promo);
  const habit = habitOf(promo);
  const owner = save.role === "owner";
  const graded =
    save.showReport && save.showReport.promoName === promo.name
      ? gradeCard(promo, save.showReport.segments, save, save.showReport.kind)
      : null;
  const who = promo.bookerName || "The booker";

  return (
    <div className="mt-4 space-y-5 text-sm">
      <section>
        <p className="text-xs uppercase tracking-widest text-subtle">What they bought</p>
        <h4 className="poster mt-1 text-2xl leading-none">{profile.label}</h4>
        <p className="mt-2 text-muted">{profile.audience}</p>
        <ul className="mt-3 space-y-1 text-muted">
          {profile.expects.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {owner ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {PRODUCT_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                className={profile.id === id ? "div-chip on" : "div-chip"}
                onClick={() => save.setProduct(id)}
              >
                {PRODUCTS[id].label}
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-muted">
            {promo.ownerName} sells this. You can write a different card. The towns still grade you against it.
          </p>
        )}
        {owner ? (
          <p className="mt-2 text-xs text-subtle">Changing it costs a little popularity. The towns have to learn the new show.</p>
        ) : null}
      </section>

      <section>
        <p className="text-xs uppercase tracking-widest text-subtle">How the last card booked</p>
        {graded && graded.lines.length ? (
          <>
            <p className="poster mt-1 text-xl leading-none">
              {graded.score} · {graded.tone}
            </p>
            <ul className="mt-2 space-y-1 text-muted">
              {graded.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-2 text-muted">No card graded yet.</p>
        )}
      </section>

      <section>
        <p className="text-xs uppercase tracking-widest text-subtle">The pencil</p>
        <h4 className="poster mt-1 text-xl leading-none">
          {who} · {HABITS[habit].label}
        </h4>
        <p className="mt-2 text-muted">{HABITS[habit].does}</p>
        <p className="mt-2 text-muted">{pencilExplain(promo)}</p>
        <p className="mt-2 text-muted">A card you write by hand beats the pencil.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {HABIT_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              className={habit === id ? "div-chip on" : "div-chip"}
              onClick={() => save.setBookerHabit(id)}
            >
              {HABITS[id].label}
            </button>
          ))}
        </div>
        {owner ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {PENCIL.map((row) => (
              <button
                key={row.id}
                type="button"
                className={(promo.pencil ?? "clash") === row.id ? "div-chip on" : "div-chip"}
                onClick={() => save.setPencil(row.id)}
              >
                {row.label}
              </button>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
