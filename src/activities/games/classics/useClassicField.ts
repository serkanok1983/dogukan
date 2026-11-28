"use client";

import { useLayoutEffect, useState, type RefObject } from "react";

/** Keep the vertical physics scale while exposing the sea, sky or track across the whole field. */
export function useClassicWidth(
  canvas: RefObject<HTMLCanvasElement | null>,
  initialWidth: number,
  height: number,
) {
  const [width, setWidth] = useState(initialWidth);
  useLayoutEffect(() => {
    const field = canvas.current?.parentElement;
    if (!field) return;
    const resize = () => {
      if (field.clientWidth && field.clientHeight)
        setWidth(
          Math.max(
            1,
            Math.round((height * field.clientWidth) / field.clientHeight),
          ),
        );
    };
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    observer?.observe(field);
    window.addEventListener("resize", resize);
    resize();
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [canvas, height]);
  return width;
}
