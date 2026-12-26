import type { Board } from "@/lib/api";

const GAP = 6;

/** The array as a row of cells. Cells and pointers slide when they move. */
export function ArrayBoard({ board }: { board: Board }) {
  const { name, cells, hidden, pointers, marked } = board;
  const width = `calc((100% - ${(cells.length - 1) * GAP}px) / ${cells.length})`;
  const left = (index: number) => `calc(${index} * (${width} + ${GAP}px))`;
  const small = cells.length > 8;

  return (
    <figure
      aria-label={inWords(board)}
      className="rounded-2xl border border-line bg-panel px-3.5 pt-2.5 pb-2"
    >
      <figcaption className="mb-1.5 font-mono text-xs text-soft">
        {name}
        {hidden > 0 && ` · first ${cells.length}, ${hidden} more`}
      </figcaption>
      <div
        aria-hidden="true"
        className="relative mx-auto h-[86px]"
        // Short arrays keep square-ish cells instead of filling the row.
        style={{ maxWidth: cells.length * 58 }}
      >
        {cells.map((_, index) => (
          <span
            key={`index-${index}`}
            className="absolute top-0 text-center font-mono text-[10px] text-muted"
            style={{ width, left: left(index) }}
          >
            {index}
          </span>
        ))}
        {/* Drawn in id order, so a swap moves cells instead of redrawing them. */}
        {cells
          .map((cell, index) => ({ ...cell, index }))
          .sort((a, b) => a.id - b.id)
          .map(({ id, value, index }) => (
            <span
              key={id}
              className={`absolute top-4 grid h-11 place-items-center overflow-hidden rounded-[10px] border font-mono font-semibold transition-all duration-500 motion-reduce:transition-none ${small ? "text-xs" : "text-base"} ${
                marked.includes(index)
                  ? "border-amber bg-amber text-ink"
                  : pointers.some((pointer) => pointer.index === index)
                    ? "border-amber bg-ink text-white"
                    : "border-line bg-ink text-white"
              }`}
              style={{ width, left: left(index) }}
            >
              {value}
            </span>
          ))}
        {[...pointers]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((pointer) => {
            const sharing = pointers.filter(
              ({ index }) => index === pointer.index,
            );
            const place = sharing.findIndex(
              ({ name }) => name === pointer.name,
            );
            return (
              <span
                key={pointer.name}
                className="absolute top-[62px] text-center font-mono text-xs font-bold whitespace-nowrap text-amber-soft transition-all duration-500 motion-reduce:transition-none"
                style={{
                  width: `calc(${width} / ${sharing.length})`,
                  left: `calc(${left(pointer.index)} + ${place} * ${width} / ${sharing.length})`,
                }}
              >
                ↑{pointer.name}
              </span>
            );
          })}
      </div>
    </figure>
  );
}

function inWords({ name, cells, pointers }: Board): string {
  const values = cells.map(({ value }) => value).join(", ");
  const places = pointers.map(
    (each) => `, ${each.name} at index ${each.index}`,
  );
  return `${name}: ${values}${places.join("")}`;
}
