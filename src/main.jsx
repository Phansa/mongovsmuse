import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import TrackEditor from "./components/TrackEditor.jsx";
import StingEditor from "./components/StingEditor.jsx";
import VersionTag from "./components/VersionTag.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import "./App.css";

// ?editor opens the song editor instead of the game; ?editor/<song> opens it on that song.
const isEditor = /^\?editor(\/|&|=|$)/.test(location.search);
// ?stings opens the cutscene sound review page.
const isStings = /^\?stings(&|=|$)/.test(location.search);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>{isStings ? <StingEditor /> : isEditor ? <TrackEditor /> : <App />}</ErrorBoundary>
    {(isStings || isEditor) && <VersionTag />}
  </StrictMode>,
);
