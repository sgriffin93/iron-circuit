import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useViewport } from "@/hooks/use-viewport";

export function TouchPad({
  onVec,
  onAct,
  actLabel = "Talk",
  hidden,
}: {
  onVec: (x: number, y: number) => void;
  onAct: () => void;
  actLabel?: string;
  hidden?: boolean;
}) {
  const vp = useViewport();
  const origin = useRef<{ x: number; y: number } | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const show = vp.showTouchPad && !hidden;
  const onVecRef = useRef(onVec);
  onVecRef.current = onVec;

  const radius = vp.isCover ? 36 : 46;

  useEffect(() => {
    if (!show) {
      onVecRef.current(0, 0);
      setKnob({ x: 0, y: 0 });
    }
  }, [show]);

  const move = (e: React.PointerEvent) => {
    if (!origin.current) return;
    const dx = e.clientX - origin.current.x;
    const dy = e.clientY - origin.current.y;
    const mag = Math.hypot(dx, dy);
    const scale = mag > radius ? radius / mag : 1;
    const kx = dx * scale;
    const ky = dy * scale;
    setKnob({ x: kx, y: ky });
    const nx = mag < 8 ? 0 : kx / radius;
    const ny = mag < 8 ? 0 : ky / radius;
    onVecRef.current(nx, ny);
  };

  const release = () => {
    origin.current = null;
    setKnob({ x: 0, y: 0 });
    onVecRef.current(0, 0);
  };

  return (
    <div
      className={cn("touch-pad", !show && "touch-pad-off")}
      aria-hidden={!show}
    >
      <div
        className="touch-stick"
        onPointerDown={(e) => {
          origin.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <div
          className="touch-knob"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>
      <button
        type="button"
        className="touch-act"
        onPointerDown={(e) => {
          e.preventDefault();
          onAct();
        }}
      >
        {actLabel}
      </button>
    </div>
  );
}
