import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import TrackEditor from "./components/TrackEditor.jsx";
import "./App.css";

// ?editor opens the song editor instead of the game.
const isEditor = new URLSearchParams(location.search).has("editor");

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {isEditor ? <TrackEditor /> : <App />}
  </StrictMode>,
);
