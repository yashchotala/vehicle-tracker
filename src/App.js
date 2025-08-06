import { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Polyline, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import markerIconPng from 'leaflet/dist/images/marker-icon.png';
import './App.css';

const markerIcon = new L.Icon({
  iconUrl: markerIconPng,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

function App() {
  const [routeData, setRouteData] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [fractionIndex, setFractionIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    fetch("/dummy-route.json")
      .then((res) => res.json())
      .then((data) => setRouteData(data));
  }, []);

  useEffect(() => {
    if (isPlaying && routeData.length > 1) {
      intervalRef.current = setInterval(() => {
        setFractionIndex((prevFraction) => {
          if (prevFraction < 1) {
            return prevFraction + 0.01; // Smooth transition
          } else {
            if (currentIndex < routeData.length - 2) {
              setCurrentIndex((prev) => prev + 1);
              setElapsedTime((t) => t + 5);
              return 0;
            } else {
              clearInterval(intervalRef.current);
              return 1;
            }
          }
        });
      }, 50); // smooth update every 50ms
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isPlaying, currentIndex, routeData]);

  if (routeData.length === 0) return <div className="loading-text">Loading Map...</div>;

  const currentPoint = routeData[currentIndex];
  const nextPoint = routeData[Math.min(currentIndex + 1, routeData.length - 1)];

  const interpolatedLat = currentPoint.latitude + (nextPoint.latitude - currentPoint.latitude) * fractionIndex;
  const interpolatedLng = currentPoint.longitude + (nextPoint.longitude - currentPoint.longitude) * fractionIndex;

  const currentPosition = [interpolatedLat, interpolatedLng];

  const routePolyline = routeData.slice(0, currentIndex + 1).map((point) => [
    point.latitude,
    point.longitude,
  ]);

  // Add interpolated point to polyline (optional)
  routePolyline.push([interpolatedLat, interpolatedLng]);

  const calculateSpeed = () => {
    if (!currentPoint.timestamp || !nextPoint.timestamp) return 0;
    const timeDiff = (new Date(nextPoint.timestamp) - new Date(currentPoint.timestamp)) / 1000;
    if (timeDiff === 0) return 0;

    const R = 6371;
    const dLat = (nextPoint.latitude - currentPoint.latitude) * (Math.PI / 180);
    const dLon = (nextPoint.longitude - currentPoint.longitude) * (Math.PI / 180);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(currentPoint.latitude * (Math.PI / 180)) * Math.cos(nextPoint.latitude * (Math.PI / 180)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    const speed = (distance / (timeDiff / 3600));
    return speed.toFixed(2);
  };

  return (
    <div className="app-container">
      <MapContainer center={[20.5937, 78.9629]} zoom={5} className="map-container">
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Polyline positions={routePolyline} color="blue" />
        <Marker position={currentPosition} icon={markerIcon}>
          <Popup>
            Lat: {interpolatedLat.toFixed(5)} <br />
            Lng: {interpolatedLng.toFixed(5)} <br />
            Time: {elapsedTime}s
          </Popup>
        </Marker>
      </MapContainer>

      <div className="control-panel">
        <button className="play-button" onClick={() => setIsPlaying(!isPlaying)}>
          {isPlaying ? "Pause" : "Play"}
        </button>
        <div className="info"><strong>Coordinates:</strong> {interpolatedLat.toFixed(5)}, {interpolatedLng.toFixed(5)}</div>
        <div className="info"><strong>Elapsed Time:</strong> {elapsedTime}s</div>
        <div className="info"><strong>Speed:</strong> {calculateSpeed()} km/h</div>
      </div>
    </div>
  );
}

export default App;
