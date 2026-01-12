import { useEffect, useState } from "react";
import { getCurrentWeather } from "../api/weatherAPI";
import TerrainViewer from "../three/TerrainViewer";

export default function TerrainRainScene() {
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWeather = async () => {
      const data = await getCurrentWeather();
      setWeatherData(data);
      setLoading(false);
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div>Loading weather...</div>;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", height: "100vh" }}>
      <div style={{ padding: 12 }}>
        <div style={{ fontWeight: 700 }}>Real-time Weather</div>
        <div style={{ marginTop: 8 }}>
          Weather: {weatherData.description}
        </div>
        <div>Temp: {weatherData.temp?.toFixed(1)}°C</div>
        <div>Rain: {(weatherData.rainIntensity * 100).toFixed(0)}%</div>
        <div>Snow: {(weatherData.snowIntensity * 100).toFixed(0)}%</div>
        <div>Wind: {weatherData.windSpeed?.toFixed(1)} m/s</div>

        <div style={{ marginTop: 8, fontSize: 12, color: "#666" }}>
          Updates every 10 minutes
        </div>
      </div>

      <TerrainViewer 
      rainIntensity={weatherData.rainIntensity}
      snowIntensity={weatherData.snowIntensity}
      windSpeed={weatherData.windSpeed}
      />
    </div>
  );
}