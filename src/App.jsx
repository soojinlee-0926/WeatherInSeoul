import TerrainWeatherScene from "./scenes/TerrainWeatherScene";

export default function App() {
  return (
      <div style={{ padding: 15 }}>
        <h2 style={{ marginTop: 5}}>Weather in Seoul </h2>
      <div style={{ marginTop: 10, height: "80vh" }}>
        <TerrainWeatherScene />
      </div>
    </div>
  );
}