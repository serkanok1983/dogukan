"use client";

import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import { STAGES } from "./world";
import "./stage-picker.css";

type Props = {
  onSelect(index: number): void;
  onBack(): void;
};

export function SkyStagePicker({ onSelect, onBack }: Props) {
  const backButton = useRef<HTMLButtonElement>(null);
  const description = useId();

  useEffect(() => {
    const opener = document.activeElement;
    backButton.current?.focus({ preventScroll: true });
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, []);

  function handleKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onBack();
    } else if (event.key === "Tab") {
      const buttons = event.currentTarget.querySelectorAll("button");
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  return (
    <section className="gf-sky-picker" role="dialog" aria-modal="true" aria-label="Bölüm seç" aria-describedby={description} onKeyDown={handleKeys}>
      <div className="gf-sky-picker-panel">
        <header className="gf-sky-picker-header">
          <h2>Bölüm seç</h2>
          <button ref={backButton} type="button" className="gf-sky-picker-back" onClick={onBack}>
            <span aria-hidden="true">←</span> Geri
          </button>
        </header>
        <p id={description}>Seçtiğin ada baştan açılır. Macera kaydın korunur.</p>
        <div className="gf-sky-picker-islands">
          {STAGES.map((stage, index) => (
            <button key={stage.biome} type="button" className="gf-sky-picker-island" data-biome={stage.biome} onClick={() => onSelect(index)}>
              <span className="gf-sky-picker-view" aria-hidden="true">
                <span className="gf-sky-picker-landmark" />
              </span>
              <span className="gf-sky-picker-name">{stage.name}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default SkyStagePicker;
