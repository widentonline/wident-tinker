import teninvent from "../../docs/logos/teninvent.png";
import webdirect from "../../docs/logos/webdirect.png";
import { APP_VERSION, REPO_URL, teams } from "../lib/about.js";
import { followLink } from "../lib/openLink.js";
import AboutMark from "./AboutMark.jsx";
import AboutTeam from "./AboutTeam.jsx";

const logos = { webdirect, teninvent };

export default function AboutFlyout({ onClose }) {
  return (
    <div className="about-modal">
      <div className="about-window" role="dialog" aria-label="About Wident Tinker">
        <header>
          <span>About</span>
          <button type="button" onClick={onClose}>Close</button>
        </header>
        <AboutMark />
        <h2>Wident Tinker</h2>
        <p className="about-version">Version {APP_VERSION}</p>
        <p className="about-repo">
          <a href={REPO_URL} onClick={followLink}>github.com/widentonline/wident-tinker</a>
        </p>
        <p className="about-lead">
          A scratchpad for PHP and Laravel. Run a snippet on this Mac, or send it over SSH to a remote project.
        </p>
        <div className="about-teams">
          {teams.map((team) => (
            <AboutTeam key={team.id} logo={logos[team.id]} {...team} />
          ))}
        </div>
      </div>
    </div>
  );
}
