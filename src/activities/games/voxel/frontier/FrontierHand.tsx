import type { ToolId } from "./craft";

/** First-person equipment drawn in the same flat facets as the world meshes. */
export default function FrontierHand({
  tool,
}: {
  tool: ToolId | "hand" | "piece";
}) {
  const axe = tool === "axe" || tool === "ironAxe";
  const metal =
    tool === "copperPick"
      ? ["#f4ae73", "#c0794c", "#814d37"]
      : ["#b9c7bd", "#799188", "#4d6666"];
  return (
    <svg viewBox="0 0 160 160" aria-hidden="true" focusable="false">
      {tool === "piece" ? (
        <>
          <path fill="#c79254" d="m57 59 38-19 37 20-38 20z" />
          <path fill="#ac753f" d="m57 59 37 21v46l-37-21z" />
          <path fill="#795032" d="m94 80 38-20v45l-38 21z" />
          <path
            d="m59 72 35 20 36-19m-71 14 35 20 36-19"
            fill="none"
            stroke="#654b37"
            strokeWidth="2"
          />
        </>
      ) : (
        tool !== "hand" && (
          <>
            <path fill="#885935" d="m58 131-7-6 49-90 9 7z" />
            <path fill="#d1a36c" d="m51 125 4 2 52-86-7-6z" />
            {axe ? (
              <>
                <path
                  fill={metal[2]}
                  d="m82 26 25 4 25 13-6 27-20 8-17-13 11-22-22-5z"
                />
                <path
                  fill={metal[1]}
                  d="m84 23 25 3 25 14-8 25-18 8-14-11 10-22-25-6z"
                />
                <path
                  fill={metal[0]}
                  d="m106 70 20-8 8-22-4 23-4 7-17 8-15-15z"
                />
              </>
            ) : (
              <>
                <path
                  fill={metal[2]}
                  d="m41 35 28-14 37 7 24 13 16 29-24-18-28-9-24-6-30 8z"
                />
                <path
                  fill={metal[1]}
                  d="m38 35 28-18 40 7 26 17 14 29-22-27-23-10-32-4z"
                />
                <path fill={metal[0]} d="m39 35 27-18 41 7 17 12-24-7-32-6z" />
              </>
            )}
            <path fill="#ad7948" d="m92 33 12 4-4 13-12-4z" />
            <path fill="#e3ba80" d="m92 33 12 4-2 5-12-4z" />
          </>
        )
      )}
      <path
        fill="#af7155"
        d={
          tool === "hand"
            ? "m67 90 7-15 24-6 22 15 7 22-13 21-35 10-21-22z"
            : "m77 89 20-8 17 14-3 21-19 20-27-11 1-23z"
        }
      />
      <path
        fill="#e0ab76"
        d={
          tool === "hand"
            ? "m69 84 7-13 25-5 20 14-10 17-25 5-17-6z"
            : "m73 91 15-12 15 2 10 10-11 15-16-4-12 6-8-9z"
        }
      />
      <path fill="#2d5953" d="m87 117 24-11 14 8 28 46H75l-12-26z" />
      <path fill="#55887a" d="m64 127 23-14 26-10 8 10-30 17-12 14z" />
    </svg>
  );
}
