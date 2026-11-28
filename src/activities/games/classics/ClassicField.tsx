import type { CSSProperties, ReactNode } from "react";
import "./classic-stage.css";

export function ClassicField({
  width,
  height,
  children,
}: {
  width: number;
  height: number;
  children: ReactNode;
}) {
  return (
    <div
      className="gf-classic-field"
      style={{ "--classic-ratio": width / height } as CSSProperties}
    >
      {children}
    </div>
  );
}
