import React, { useState, useEffect } from 'react';
import { getWeatherData, getCityFromCoords, getSkyImage } from '../weatherService';

export default function HomePage({ darkMode, provider }) {
  const [weather, setWeather] = useState(null);
  const [locationName, setLocationName] = useState('Detecting location...');
  const [loading, setLoading] = useState(true);
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const savedLocations = JSON.parse(localStorage.getItem('saved_locations') || '[]');
    const primary = savedLocations.find(loc => loc.isMain);

    if (primary) {
      setCoords({ lat: primary.lat, lon: primary.lon });
      setLocationName(primary.name);
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setCoords({ lat: latitude, lon: longitude });
          const city = await getCityFromCoords(latitude, longitude);
          setLocationName(city);
        },
        () => {
          setCoords({ lat: 51.5074, lon: -0.1278 });
          setLocationName('London (Default)');
        }
      );
    } else {
      setCoords({ lat: 51.5074, lon: -0.1278 });
      setLocationName('London (Default)');
    }
  }, []);

  useEffect(() => {
    if (coords) {
      loadWeather(coords.lat, coords.lon, provider);
    }
  }, [coords, provider]);

  const loadWeather = async (lat, lon, currentProvider) => {
    setLoading(true);
    setError('');
    try {
      const data = await getWeatherData(lat, lon, currentProvider);
      setWeather(data);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error loading weather data');
    } finally {
      setLoading(false);
    }
  };

  const cardBgClass = darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100';
  const textPrimaryClass = darkMode ? 'text-gray-100' : 'text-gray-800';
  const textMutedClass = darkMode ? 'text-gray-400' : 'text-gray-500';

  return (
    <div className="space-y-4 sm:space-y-6">
      {error && (
        <div className="bg-red-500/10 text-red-400 p-3 rounded-xl border border-red-500/20 text-xs sm:text-sm">
          {error}. Click the ⚡/🗝️ badge in the header to switch providers.
        </div>
      )}

      {loading && <div className={`p-8 text-center font-medium ${textMutedClass}`}>Loading weather data...</div>}

      {!loading && weather && (
        <>
          {/* Main Card with Dynamic Sky Background Image */}
          <div 
            className="relative overflow-hidden text-white p-5 sm:p-6 rounded-2xl shadow-xl bg-cover bg-center transition-all duration-500"
            style={{ 
              backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.55)), url(${getSkyImage(weather.current.weather[0].description)})` 
            }}
          >
            <div className="flex justify-between items-start gap-2 relative z-10">
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl sm:text-3xl font-bold drop-shadow-md truncate">{locationName}</h1>
                <p className="text-xs sm:text-sm opacity-90 drop-shadow">
                  {new Date(weather.current.dt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              
              {/* Single Line Fixed Sky Status Badge */}
              <span className="capitalize text-xs sm:text-sm font-semibold bg-black/40 backdrop-blur-md border border-white/20 px-3 py-1 rounded-full drop-shadow whitespace-nowrap shrink-0">
                {weather.current.weather[0].description}
              </span>
            </div>

            <div className="mt-6 sm:mt-8 flex items-baseline space-x-3 relative z-10">
              <span className="text-5xl sm:text-6xl font-extrabold drop-shadow-lg">{Math.round(weather.current.temp)}°C</span>
              <span className="text-sm sm:text-lg opacity-90 drop-shadow">Feels like {Math.round(weather.current.feels_like)}°C</span>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
            {[
              { label: 'Wind', value: `${weather.current.wind_speed} m/s` },
              { label: 'Humidity', value: `${weather.current.humidity}%` },
              { label: 'Visibility', value: `${(weather.current.visibility / 1000).toFixed(1)} km` },
              { label: 'Pressure', value: `${weather.current.pressure} hPa` },
              { label: 'UV Index', value: weather.current.uvi },
              { label: 'Dew Point', value: `${Math.round(weather.current.dew_point)}°C` }
            ].map((metric, i) => (
              <div key={i} className={`p-3 sm:p-4 rounded-xl shadow border transition ${cardBgClass}`}>
                <p className={`text-[10px] sm:text-xs font-medium ${textMutedClass}`}>{metric.label}</p>
                <p className={`text-lg sm:text-xl font-bold ${textPrimaryClass}`}>{metric.value}</p>
              </div>
            ))}
          </div>

          {/* Hourly Forecast */}
          <div className={`p-4 sm:p-6 rounded-2xl shadow border transition ${cardBgClass}`}>
            <h2 className={`text-base sm:text-lg font-bold mb-3 sm:mb-4 ${textPrimaryClass}`}>Hourly Forecast</h2>
            <div className="flex space-x-4 sm:space-x-6 overflow-x-auto pb-2">
              {weather.hourly.slice(0, 24).map((item, index) => (
                <div key={index} className="flex flex-col items-center min-w-[50px]">
                  <span className={`text-[10px] sm:text-xs ${textMutedClass}`}>
                    {new Date(item.dt * 1000).getHours()}:00
                  </span>
                  <img
                    src={`https://openweathermap.org/img/wn/${item.weather[0].icon}.png`}
                    alt="weather icon"
                    className="w-8 h-8 sm:w-10 sm:h-10"
                  />
                  <span className={`font-semibold text-xs sm:text-sm ${textPrimaryClass}`}>{Math.round(item.temp)}°C</span>
                </div>
              ))}
            </div>
          </div>

          {/* 5-Day Forecast */}
          <div className={`p-4 sm:p-6 rounded-2xl shadow border transition ${cardBgClass}`}>
            <h2 className={`text-base sm:text-lg font-bold mb-3 sm:mb-4 ${textPrimaryClass}`}>5-Day Forecast</h2>
            <div className={`divide-y ${darkMode ? 'divide-gray-800' : 'divide-gray-100'}`}>
              {weather.daily.slice(0, 5).map((day, index) => (
                <div key={index} className="py-2.5 sm:py-3 flex justify-between items-center text-xs sm:text-sm">
                  <span className={`w-20 sm:w-24 font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    {new Date(day.dt * 1000).toLocaleDateString('en-US', { weekday: 'short' })}
                  </span>
                  <div className="flex items-center space-x-2 flex-1 justify-center">
                    <img
                      src={`https://openweathermap.org/img/wn/${day.weather[0].icon}.png`}
                      alt="weather icon"
                      className="w-7 h-7 sm:w-8 sm:h-8"
                    />
                    <span className={`capitalize text-[10px] sm:text-xs whitespace-nowrap hidden xs:inline ${textMutedClass}`}>
                      {day.weather[0].main}
                    </span>
                  </div>
                  <div className="text-right font-medium">
                    <span className={textPrimaryClass}>{Math.round(day.temp.max)}°C</span>
                    <span className="text-gray-400 ml-2">{Math.round(day.temp.min)}°C</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}