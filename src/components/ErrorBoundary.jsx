import { Component } from "react";

// Shows a friendly message instead of a blank page if something crashes,
// with a way to clear saved songs/settings in case those caused it.
export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ maxWidth: 560, margin: "60px auto", textAlign: "center", color: "#e9e6ff", fontFamily: "Trebuchet MS, sans-serif" }}>
        <h2>Something went wrong 🌱</h2>
        <p style={{ opacity: .8 }}>{String(this.state.error?.message || this.state.error)}</p>
        <button onClick={() => location.reload()} style={{ marginRight: 8 }}>Reload</button>
        <button onClick={() => {
          for (const k of ["mvm-tracks", "mvm-muted", "mvm-shuffle"]) localStorage.removeItem(k);
          location.href = location.pathname;
        }}>Reset saved songs and settings</button>
      </div>
    );
  }
}
