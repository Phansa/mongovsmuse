// The build's version, top right on every screen (game, Song Studio, cutscene sounds).
export default function VersionTag() {
  return (
    <a className="version" href="https://github.com/Phansa/mongovsmuse/commits/main" target="_blank" rel="noreferrer"
      title={`Built ${__APP_BUILT__} from commit ${__APP_COMMIT__}`}>v{__APP_VERSION__} · {__APP_COMMIT__}</a>
  );
}
