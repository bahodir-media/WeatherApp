import React, { useState, useEffect } from 'react';
import { getCoordsFromQuery, getLocationSuggestions, getWeatherData, getSkyImage } from '../weatherService';

export default function LocationsPage({ darkMode }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [savedLocations, setSavedLocations] = useState([]);
  const [error, setError] = useState('');
  const [previewData, setPreviewData] = useState({});
  const [loadingPreview, setLoadingPreview] = useState(null);

  useEffect(() => {
    const items = JSON.parse(localStorage.getItem('saved_locations') || '[]');
    setSavedLocations(items);
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.trim().length >= 2) {
        const results = await getLocationSuggestions(query);
        setSuggestions(results);
      } else {
        setSuggestions([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const updateStorage = (newList) => {
    setSavedLocations(newList);
    localStorage.setItem('saved_locations', JSON.stringify(newList));
  };

  const addLocation = (loc) => {
    if (savedLocations.some((item) => item.name === loc.name)) {
      setError('Location already saved.');
      setSuggestions([]);
      return;
    }

    const newLoc = {
      id: Date.now(),
      name: loc.shortName || loc.name,
      fullName: loc.name,
      lat: loc.lat,
      lon: loc.lon,
      isMain: savedLocations.length === 0
    };

    updateStorage([...savedLocations, newLoc]);
    setQuery('');
    setSuggestions([]);
    setError('');
  };

  const handleManualSearch = async (e) => {
    e.preventDefault();
    if (!query) return;
    setError('');
    try {
      const loc = await getCoordsFromQuery(query);
      addLocation({ name: loc.name, shortName: loc.name.split(',')[0], lat: loc.lat, lon: loc.lon });
    } catch (err) {
      setError('Could not find location. Check city name or zip code.');
    }
  };

  const toggleWeatherPreview = async (id, lat, lon) => {
    if (previewData[id]) {
      const copy = { ...previewData };
      delete copy[id];
      setPreviewData(copy);
      return;
    }

    setLoadingPreview(id);
    try {
      const data = await getWeatherData(lat, lon, 'openmeteo');
      setPreviewData((prev) => ({ ...prev, [id]: data.current }));
    } catch (err) {
      console.error('Failed to load preview', err);
    } finally {
      setLoadingPreview(null);
    }
  };

  const setMainLocation = (id) => {
    const updated = savedLocations.map((loc) => ({ ...loc, isMain: loc.id === id }));
    updateStorage(updated);
  };

  const deleteLocation = (id) => {
    const updated = savedLocations.filter((loc) => loc.id !== id);
    if (updated.length > 0 && !updated.some((l) => l.isMain)) {
      updated[0].isMain = true;
    }
    updateStorage(updated);
  };

  const moveLocation = (index, direction) => {
    const updated = [...savedLocations];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= updated.length) return;

    const [movedItem] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, movedItem);
    updateStorage(updated);
  };

  const cardBgClass = darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200';
  const textPrimaryClass = darkMode ? 'text-gray-100' : 'text-gray-800';

  return (
    <div className="space-y-4 sm:space-y-6">
      <h1 className={`text-xl sm:text-2xl font-bold ${textPrimaryClass}`}>Manage Locations</h1>

      {/* Search Input */}
      <div className="relative">
        <form onSubmit={handleManualSearch} className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search City or Zip Code..."
            className={`flex-1 p-2.5 sm:p-3 text-sm border rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              darkMode ? 'bg-gray-900 border-gray-800 text-white placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900'
            }`}
          />
          <button type="submit" className="bg-blue-600 text-white px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl text-sm font-semibold hover:bg-blue-700 transition">
            Search
          </button>
        </form>

        {suggestions.length > 0 && (
          <ul className={`absolute z-20 left-0 right-0 mt-1 border rounded-xl shadow-lg max-h-60 overflow-auto divide-y ${
            darkMode ? 'bg-gray-900 border-gray-800 divide-gray-800' : 'bg-white border-gray-200 divide-gray-100'
          }`}>
            {suggestions.map((item, i) => (
              <li
                key={i}
                onClick={() => addLocation(item)}
                className={`p-3 cursor-pointer text-xs sm:text-sm flex justify-between items-center transition ${
                  darkMode ? 'hover:bg-gray-800 text-gray-200' : 'hover:bg-blue-50 text-gray-700'
                }`}
              >
                <span className="truncate pr-2">{item.name}</span>
                <span className="text-[10px] sm:text-xs bg-blue-600/20 text-blue-400 px-2 py-0.5 rounded font-semibold whitespace-nowrap">+ Add</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p className="text-red-400 text-xs sm:text-sm">{error}</p>}

      {/* Saved Locations List */}
      <div className="space-y-2.5 sm:space-y-3">
        {savedLocations.map((loc, index) => (
          <div key={loc.id} className={`rounded-xl shadow-sm border overflow-hidden transition ${cardBgClass}`}>
            <div className="p-3 sm:p-4 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center space-x-2">
                  <p className={`font-semibold text-sm sm:text-base truncate ${textPrimaryClass}`}>{loc.name}</p>
                  {loc.isMain && (
                    <span className="text-[10px] bg-green-500/20 text-green-400 font-bold px-1.5 py-0.5 rounded border border-green-500/30 whitespace-nowrap">
                      Main
                    </span>
                  )}
                </div>
              </div>

              {/* Action Icons */}
              <div className="flex items-center space-x-1 sm:space-x-1.5">
                <button
                  onClick={() => toggleWeatherPreview(loc.id, loc.lat, loc.lon)}
                  title={previewData[loc.id] ? "Hide Weather Preview" : "View Weather Preview"}
                  className={`p-1.5 sm:p-2 rounded-lg border text-xs sm:text-sm transition ${
                    previewData[loc.id]
                      ? 'bg-blue-600 text-white border-blue-600'
                      : darkMode ? 'bg-gray-800 border-gray-700 text-blue-400 hover:bg-gray-700' : 'bg-blue-50 border-blue-200 text-blue-600 hover:bg-blue-100'
                  }`}
                >
                  {loadingPreview === loc.id ? '⏳' : '👁️'}
                </button>

                {!loc.isMain && (
                  <button
                    onClick={() => setMainLocation(loc.id)}
                    title="Set as Main Location"
                    className={`p-1.5 sm:p-2 rounded-lg border text-xs sm:text-sm transition ${
                      darkMode ? 'bg-gray-800 border-gray-700 text-yellow-400 hover:bg-gray-700' : 'bg-gray-100 border-gray-200 text-yellow-600 hover:bg-gray-200'
                    }`}
                  >
                    ⭐
                  </button>
                )}

                <button
                  onClick={() => moveLocation(index, -1)}
                  disabled={index === 0}
                  title="Move Up"
                  className={`p-1.5 rounded-lg border text-xs disabled:opacity-25 ${
                    darkMode ? 'bg-gray-800 border-gray-700 text-gray-300' : 'bg-gray-100 border-gray-200 text-gray-700'
                  }`}
                >
                  ▲
                </button>
                <button
                  onClick={() => moveLocation(index, 1)}
                  disabled={index === savedLocations.length - 1}
                  title="Move Down"
                  className={`p-1.5 rounded-lg border text-xs disabled:opacity-25 ${
                    darkMode ? 'bg-gray-800 border-gray-700 text-gray-300' : 'bg-gray-100 border-gray-200 text-gray-700'
                  }`}
                >
                  ▼
                </button>

                <button
                  onClick={() => deleteLocation(loc.id)}
                  title="Delete Location"
                  className="p-1.5 sm:p-2 rounded-lg text-red-400 hover:bg-red-500/10 text-xs sm:text-sm font-bold"
                >
                  🗑️
                </button>
              </div>
            </div>

            {/* Weather Preview Card with Dynamic Sky Background Image */}
            {previewData[loc.id] && (
              <div 
                className="relative overflow-hidden text-white p-3 sm:p-4 flex justify-between items-center bg-cover bg-center transition-all duration-300 border-t border-white/10"
                style={{ 
                  backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.55)), url(${getSkyImage(previewData[loc.id].weather[0].description)})` 
                }}
              >
                <div className="relative z-10">
                  <p className="text-[10px] sm:text-xs opacity-90 capitalize drop-shadow">{previewData[loc.id].weather[0].description}</p>
                  <p className="text-xl sm:text-2xl font-bold drop-shadow-md">{Math.round(previewData[loc.id].temp)}°C</p>
                </div>
                <div className="text-right text-[10px] sm:text-xs opacity-90 space-y-0.5 relative z-10 drop-shadow">
                  <p>Feels like: {Math.round(previewData[loc.id].feels_like)}°C</p>
                  <p>Humidity: {previewData[loc.id].humidity}% | Wind: {previewData[loc.id].wind_speed} m/s</p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}