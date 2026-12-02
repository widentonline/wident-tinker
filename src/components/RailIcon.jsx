import { railPaths } from "../lib/railPaths.js";

export default function RailIcon({ name }) {
  return (
    <svg viewBox="0 0 24 24" className="rail-icon" aria-hidden="true">
      <path d={railPaths[name]} />
    </svg>
  );
}
