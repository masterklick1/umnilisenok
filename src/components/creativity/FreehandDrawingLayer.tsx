import { useRef, useState } from "react";
import type { PointerEvent } from "react";

export interface BrushStroke { d: string; color: string; width: number }
interface Props {
  strokes: BrushStroke[];
  onChange: (strokes: BrushStroke[]) => void;
  color: string;
  width: number;
  eraser?: boolean;
  disabled?: boolean;
  outlinePaths: string[];
}

export function FreehandDrawingLayer({ strokes, onChange, color, width, eraser = false, disabled = false, outlinePaths }: Props) {
  const [draft, setDraft] = useState<BrushStroke | null>(null);
  const activePointer = useRef<number | null>(null);
  const point = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(300, ((event.clientX - rect.left) / rect.width) * 300)),
      y: Math.max(0, Math.min(200, ((event.clientY - rect.top) / rect.height) * 200)),
    };
  };
  const start = (event: PointerEvent<SVGSVGElement>) => {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    activePointer.current = event.pointerId;
    const p = point(event);
    setDraft({ d: `M ${p.x.toFixed(2)} ${p.y.toFixed(2)}`, color: eraser ? "#ffffff" : color, width: eraser ? Math.max(8, width * 2.5) : width });
  };
  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (activePointer.current !== event.pointerId || !draft) return;
    event.preventDefault();
    const p = point(event);
    setDraft((current) => current ? { ...current, d: `${current.d} L ${p.x.toFixed(2)} ${p.y.toFixed(2)}` } : current);
  };
  const finish = (event: PointerEvent<SVGSVGElement>) => {
    if (activePointer.current !== event.pointerId) return;
    activePointer.current = null;
    if (draft) onChange([...strokes, draft]);
    setDraft(null);
  };
  return <svg viewBox="0 0 300 200" className={disabled ? "pointer-events-none absolute inset-0 h-full w-full" : "absolute inset-0 h-full w-full touch-none"}
    aria-label="Свободное рисование" onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish}>
    {[...strokes, ...(draft ? [draft] : [])].map((stroke, index) => <path key={index} d={stroke.d} fill="none" stroke={stroke.color} strokeWidth={stroke.width} strokeLinecap="round" strokeLinejoin="round" />)}
    {outlinePaths.map((path, index) => <path key={`outline-${index}`} d={path} fill="none" stroke="#202234" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />)}
  </svg>;
}