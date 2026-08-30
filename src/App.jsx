import React, { useState, useEffect } from 'react';
import HomePage from './components/HomePage';
import LocationsPage from './components/LocationsPage';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });
  const [provider, setProvider] = useState(() => {
    return localStorage.getItem('weather_provider') || 'openmeteo';
  });

  useEffect(() => {
    localStorage.setItem('theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const toggleProvider = () => {
    const nextProvider = provider === 'openmeteo' ? 'openweather' : 'openmeteo';
    setProvider(nextProvider);
    localStorage.setItem('weather_provider', nextProvider);
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-gray-950 text-gray-100' : 'bg-gray-50 text-gray-900'} pb-12`}>
      {/* Header / Navigation Bar */}
      <nav className={`border-b sticky top-0 z-30 backdrop-blur-md transition-colors ${darkMode ? 'bg-gray-900/80 border-gray-800' : 'bg-white/80 border-gray-200'}`}>
        <div className="max-w-4xl mx-auto flex justify-between items-center px-3 py-2 sm:px-4">
          
          {/* Logo */}
          <span className="font-bold text-lg sm:text-xl text-blue-500 tracking-tight">WeatherPulse</span>

          {/* Header Action Controls */}
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            
            {/* API Switcher Badge */}
            <button
              onClick={toggleProvider}
              title={`Active API: ${provider === 'openmeteo' ? 'Open-Meteo' : 'OpenWeather'}. Click to switch.`}
              className={`h-8 px-2.5 rounded-lg text-xs font-semibold border transition flex items-center justify-center space-x-1 ${
                darkMode 
                  ? 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700' 
                  : 'bg-gray-100 border-gray-200 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <span>{provider === 'openmeteo' ? '⚡' : '🗝️'}</span>
              <span className="hidden sm:inline uppercase text-[10px] text-blue-500 font-bold leading-none">
                {provider === 'openmeteo' ? 'Meteo' : 'OWM'}
              </span>
            </button>

            {/* Theme Toggle Button */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              title="Toggle Light/Dark Theme"
              className={`h-8 w-8 rounded-lg border text-sm transition flex items-center justify-center shrink-0 ${
                darkMode 
                  ? 'bg-gray-800 border-gray-700 text-yellow-400 hover:bg-gray-700' 
                  : 'bg-gray-100 border-gray-200 text-gray-700 hover:bg-gray-200'
              }`}
              aria-label="Toggle Theme"
            >
              {darkMode ? '☀️' : '🌙'}
            </button>

            {/* Navigation Tabs Container */}
            <div className={`flex items-center h-8 p-0.5 rounded-lg border ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-200'}`}>
              <button
                onClick={() => setActiveTab('home')}
                className={`h-full px-2.5 rounded-md font-medium text-xs sm:text-sm transition flex items-center justify-center ${
                  activeTab === 'home' 
                    ? 'bg-blue-600 text-white shadow-sm' 
                    : darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Home
              </button>
              <button
                onClick={() => setActiveTab('locations')}
                className={`h-full px-2.5 rounded-md font-medium text-xs sm:text-sm transition flex items-center justify-center ${
                  activeTab === 'locations' 
                    ? 'bg-blue-600 text-white shadow-sm' 
                    : darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Saved
              </button>
            </div>

          </div>
        </div>
      </nav>

      {/* Main View Container */}
      <main className="max-w-4xl mx-auto p-3 sm:p-4 mt-2 sm:mt-4">
        {activeTab === 'home' ? (
          <HomePage darkMode={darkMode} provider={provider} />
        ) : (
          <LocationsPage darkMode={darkMode} />
        )}
      </main>
    </div>
  );
}