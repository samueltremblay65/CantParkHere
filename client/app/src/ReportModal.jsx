
import { useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMapEvents
} from "react-leaflet";

import L from 'leaflet';

import "leaflet/dist/leaflet.css";
import "./ReportModal.css";

function LocationPicker({ position, setPosition }) {
  useMapEvents({
    click(e) {
      setPosition([e.latlng.lat, e.latlng.lng]);
    }
  });

  return position ? <Marker position={position} icon={createMarkerIcon(pinColor)}  /> : null;
}

const createMarkerIcon = (color) =>
  L.divIcon({
    className: "custom-marker-container",
    html: `<div class="custom-marker" style="background-color: ${color}"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9]
  });

const pinColor = "#ca5757";

export default function ReportModal({ isOpen, onClose, onSubmit }) {
  const [selectingLocation, setSelectingLocation] = useState(false);
  const [position, setPosition] = useState(null);
  const [fileError, setFileError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!position) {
      alert("Please select the location of the infraction.");
      return;
    }

    const formData = new FormData(e.target);
    formData.append("latitude", position[0]);
    formData.append("longitude", position[1]);

    onSubmit(formData);
    setSelectingLocation(false);
    setFileError("");
    setPosition(null);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];

    if (file && file.size > 10 * 1024 * 1024) {
        setFileError("File must be smaller than 10 MB.");
        e.target.value = "";
    } else {
        setFileError("");
    }
    };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="report-modal"onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          &times;
        </button>

        <h2>Report Infraction</h2>

        {selectingLocation && (
          <div>
            <h3>Select Location</h3>

            <p className="location-instructions">
              Click on the map to select the location of the infraction.
            </p>

            <MapContainer
              center={[45.4215, -75.6972]}
              zoom={13}
              minZoom={13}
              maxZoom={17}
              maxBounds={[
              [45.20, -75.95], // Southwest corner
              [45.55, -75.45]  // Northeast corner
              ]}
              maxBoundsViscosity={1.0}
              className="location-map"
            >
              <TileLayer
                attribution='&copy; OpenStreetMap contributors &copy; CARTO'
                url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=cb1_5q63_1_c8f5f5042c0304bfcbd4c2c0"
              />

              <LocationPicker
                position={position}
                setPosition={setPosition}
              />
            </MapContainer>

            <div className="location-actions">
              <button
                type="button"
                onClick={() => setSelectingLocation(false)}
              >
                Back
              </button>

              <button
                type="button"
                onClick={() => setSelectingLocation(false)}
                disabled={!position}
              >
                Confirm Location
              </button>
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          style={{ display: selectingLocation ? "none" : "flex" }}
        >
          <label htmlFor="license">License Plate</label>
          <input
            type="text"
            id="license"
            name="license"
            required
          />

          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            rows="3"
          />

          <label htmlFor="vehicle_type">Vehicle Type</label>
          <select id="vehicle_type" name="vehicle_type" defaultValue="car">
            <option value="car">Car</option>
            <option value="uber">Rideshare (Uber)</option>
            <option value="taxi">Taxi</option>
            <option value="delivery">Delivery</option>
            <option value="company">Company Vehicle</option>
            <option value="police">Police/City Vehicle</option>
          </select>

          <label htmlFor="image">Photo</label>
          <input
            type="file"
            id="image"
            name="image"
            accept="image/*"
            onChange={handleFileChange}
            required
          />

          {fileError && (
              <p className="file-error">{fileError}</p>
          )}

          <label>Location</label>

          <div className="location-field">
            <span>
              {position
                ? `${position[0].toFixed(6)}, ${position[1].toFixed(6)}`
                : "No location selected"}
            </span>

            <button
              type="button"
              className="secondary-button"
              onClick={() => setSelectingLocation(true)}
            >
              Select on Map
            </button>
          </div>

          <button type="submit" className="submit-button">
            Submit Report
          </button>
        </form>
      </div>
    </div>
  );
}
