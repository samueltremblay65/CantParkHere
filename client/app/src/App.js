import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import ReportModal from './ReportModal';

import Donut from './Donut';

const createMarkerIcon = (color) =>
  L.divIcon({
    className: "custom-marker-container",
    html: `<div class="custom-marker" style="background-color: ${color}"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9]
  });

const defaultColors = [
                    '#797beb',
                    '#51cf7f',
                    '#f4b13d',
                    '#ed6262',
                    '#6abfce',
                    '#ac7dd8',
                    '#c86998'
                    ]

const colorMap = { }

const name_map = {
  "uber": "rideshare (uber)",
  "company": "company vehicle",
  "police": "city/police vehicle"
};

function buildColorMap(categories) {
  Object.keys(colorMap).forEach(key => {
    delete colorMap[key];
  });

  let i = 0;
  categories.forEach((category) => {
    colorMap[category] = defaultColors[i++ % 7];
  });
}

function generateColorArray(categories) {
  const colorArray = [];

  categories.forEach((category) => {
    colorArray.push(colorMap[category]);
  });
}

function App() {
  const [locations, setLocations] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [statistics, setStatistics] = useState([[], [], []]);

  async function updateData() {
    fetch('http://localhost:5000/locations')
      .then((response) => response.json())
      .then((data) => {
         setLocations(data.reports);
      }).catch((error) => console.error('Error fetching locations:', error));

    fetch('http://localhost:5000/statistics')
      .then((response) => response.json())
      .then((data) => {
        const categories = [];
        const numbers = [];

        data.forEach(element => {
          const category = name_map[element[0]] ?? element[0];
          categories.push(category);
          console.log(category);
          numbers.push(element[1]);
        });

        buildColorMap(categories);
        const chartColors = generateColorArray(categories);
        setStatistics([categories, numbers, chartColors]);
      })
      .catch((error) => console.error('Error fetching locations:', error));
  }

  useEffect(() => {
    updateData();
  }, []);

  const handleReportSubmit = async (formData) => {
    await fetch('http://localhost:5000/report', {
      method: 'POST',
      body: formData
    });

    setShowModal(false);

    await updateData();
  };

  return (
    <div>
      <div className='flex'>
        <div className='sidebar'>
          <h1>You Can't Park Here</h1>
          <hr/>
          <p>Map of Ottawa parking infractions that put cyclists in danger.</p>
          <p>You can report infractions by using the button below or on our mobile app.</p>
          <button className="fancy_button" onClick={()=> {setShowModal(true)}}>Report Infraction</button>

          <br></br>
          <br></br>
          <hr/>
          
          <div className='statistics'>
            <p><b>{locations.length}</b> infractions reported this week</p>
            
            <Donut
              categories={statistics[0]}
              numbers={statistics[1]}
              colors={statistics[2]}
            />

            <br></br>
            {locations.length > 0 && <button className='fancy_button'>All Statistics</button>}
          </div>


        </div>
        <div className='map'>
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
            style={{ height: '100%', width: '100%' }}
          >
          <TileLayer
            attribution='&copy; OpenStreetMap contributors &copy; CARTO'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=cb1_5q63_1_c8f5f5042c0304bfcbd4c2c0"
          />

            {locations.map((location) => (
              <Marker 
                key={location.id}
                position={[location.latitude, location.longitude]}
                icon={createMarkerIcon(colorMap[name_map[location.vehicle_type] ?? location.vehicle_type])}
              >
                <Popup>
                  <h3>Parking Infraction</h3>
                  <img src={`http://localhost:5000/images/${location.image}`} alt='evidence' width="100%"></img>
                  {location.description && <p>{location.description}</p>}
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
        </div>
              <ReportModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSubmit={handleReportSubmit}
        />
    </div>
  );
}

export default App;