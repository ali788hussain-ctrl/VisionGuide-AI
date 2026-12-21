
import Camera from "./components/Camera";
import "./App.css";

function App() {
  return (
    <div className="app">
      <header>
        <h1>VisionGuide AI</h1>
        <p>Your AI-powered visual assistance system</p>
      </header>

      <main>
        <Camera />
      </main>
    </div>
  );
}

export default App;
