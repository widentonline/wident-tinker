import { followLink } from "../lib/openLink.js";

export default function AboutTeam({ logo, name, site, email }) {
  return (
    <article className="about-team">
      <img src={logo} alt="" />
      <a href={site} onClick={followLink}>{name}</a>
      <a href={`mailto:${email}`} onClick={followLink}>{email}</a>
    </article>
  );
}
