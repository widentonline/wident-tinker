import { colors } from "../lib/sshSessions.js";

export default function ConnectionColors({ color, onChange }) {
  return (
    <span className="swatches">
      {colors.map((item) => (
        <button
          key={item}
          type="button"
          className={item === color ? "swatch on" : "swatch"}
          style={{ background: item }}
          aria-label={item}
          onClick={() => onChange(item)}
        />
      ))}
    </span>
  );
}
