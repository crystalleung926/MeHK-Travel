import React, { useState } from 'react';
import { GoogleMap } from '../components/GoogleMap';
import { MapController } from '../controllers/MapController';
import type { MapMarker, MapCoordinates } from '../controllers/MapController';

/**
 * Example component showing how to use the MapController
 * This can be used anywhere in your application
 */
export const MapControllerExample: React.FC = () => {
  const [mapController, setMapController] = useState<MapController | null>(null);
  const [markers, setMarkers] = useState<MapMarker[]>([]);

  // Example markers
  const exampleMarkers: MapMarker[] = [
    {
      id: 'marker1',
      position: { lat: 22.3193, lng: 114.1694 }, // Hong Kong
      title: 'Hong Kong',
      label: '1',
      infoWindow: {
        content: '<div><h3>Hong Kong</h3><p>Welcome to Hong Kong!</p></div>'
      }
    },
    {
      id: 'marker2',
      position: { lat: 22.2783, lng: 114.1747 }, // Causeway Bay
      title: 'Causeway Bay',
      label: '2',
      infoWindow: {
        content: '<div><h3>Causeway Bay</h3><p>Shopping district</p></div>'
      }
    }
  ];

  const handleMapReady = (controller: MapController) => {
    setMapController(controller);
    setMarkers(exampleMarkers);
  };

  const addRandomMarker = () => {
    if (!mapController) return;

    const randomLat = 22.2 + Math.random() * 0.3;
    const randomLng = 114.1 + Math.random() * 0.3;
    
    const newMarker: MapMarker = {
      id: `marker_${Date.now()}`,
      position: { lat: randomLat, lng: randomLng },
      title: `Random Location ${markers.length + 1}`,
      label: (markers.length + 1).toString(),
      infoWindow: {
        content: `<div><h3>Random Location ${markers.length + 1}</h3><p>Added dynamically!</p></div>`
      }
    };

    setMarkers(prev => [...prev, newMarker]);
  };

  const centerOnHongKong = () => {
    if (mapController) {
      mapController.setCenterAndZoom({ lat: 22.3193, lng: 114.1694 }, 13);
    }
  };

  const fitAllMarkers = () => {
    if (mapController && markers.length > 0) {
      const coordinates: MapCoordinates[] = markers.map(marker => marker.position);
      mapController.fitBounds(coordinates);
    }
  };

  const clearAllMarkers = () => {
    if (mapController) {
      mapController.clearMarkers();
      setMarkers([]);
    }
  };

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">Map Controller Example</h2>
      
      {/* Control Buttons */}
      <div className="mb-4 space-x-2">
        <button
          onClick={addRandomMarker}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Add Random Marker
        </button>
        <button
          onClick={centerOnHongKong}
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          Center on Hong Kong
        </button>
        <button
          onClick={fitAllMarkers}
          className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
        >
          Fit All Markers
        </button>
        <button
          onClick={clearAllMarkers}
          className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
        >
          Clear All Markers
        </button>
      </div>

      {/* Map */}
      <div className="h-96 border rounded-lg">
        <GoogleMap
          center={{ lat: 22.3193, lng: 114.1694 }}
          zoom={13}
          markers={markers}
          onMapReady={handleMapReady}
          mapTypeControl={false}
          streetViewControl={false}
          fullscreenControl={false}
          zoomControl={true}
        />
      </div>

      {/* Status */}
      <div className="mt-4 text-sm text-gray-600">
        Map Controller: {mapController ? 'Ready' : 'Not Ready'} | 
        Markers: {markers.length}
      </div>
    </div>
  );
};

export default MapControllerExample;

