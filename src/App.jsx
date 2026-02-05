import FallMultiplyCanvas from "./components/FallMultiplyCanvas";

export default function App() {
  return (
    <div style={{ textAlign: "center", marginTop: 20 }}>
      <h2>Fall & Multiply</h2>
      <h4>If any ball touch the gap, two more balls enter the circle.</h4>
      <h4>🔊 Click anywhere to enable sound 🔊</h4>
      <FallMultiplyCanvas />
    </div>
  );
}
