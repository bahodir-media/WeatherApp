const OPENWEATHER_API_KEY = import.meta.env.VITE_OPENWEATHER_KEY;
const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_KEY;

// 1. Open-Meteo Provider (No API Key Required)
export const getOpenMeteoData = async (lat, lon) => {
  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,surface_pressure,wind_speed_10m,weather_code&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`
  );
  if (!response.ok) throw new Error("Failed to fetch from Open-Meteo");
  const data = await response.json();

  const getWeatherDetails = (code) => {
    if (code === 0) return { main: 'Clear', description: 'Clear sky', icon: '01d' };
    if (code <= 3) return { main: 'Clouds', description: 'Partly cloudy', icon: '03d' };
    if (code <= 48) return { main: 'Fog', description: 'Foggy', icon: '50d' };
    if (code <= 67) return { main: 'Rain', description: 'Rainy', icon: '10d' };
    if (code <= 77) return { main: 'Snow', description: 'Snowy', icon: '13d' };
    return { main: 'Thunderstorm', description: 'Thunderstorm', icon: '11d' };
  };

  const currentDetails = getWeatherDetails(data.current.weather_code);

  return {
    current: {
      dt: Math.floor(Date.now() / 1000),
      temp: data.current.temperature_2m,
      feels_like: data.current.apparent_temperature,
      humidity: data.current.relative_humidity_2m,
      pressure: data.current.surface_pressure,
      wind_speed: data.current.wind_speed_10m,
      visibility: 10000,
      uvi: 'N/A',
      dew_point: Math.round(data.current.temperature_2m - ((100 - data.current.relative_humidity_2m) / 5)),
      weather: [currentDetails]
    },
    hourly: data.hourly.time.slice(0, 24).map((t, idx) => ({
      dt: Math.floor(new Date(t).getTime() / 1000),
      temp: data.hourly.temperature_2m[idx],
      weather: [getWeatherDetails(data.hourly.weather_code[idx])]
    })),
    daily: data.daily.time.slice(1, 6).map((t, idx) => ({
      dt: Math.floor(new Date(t).getTime() / 1000),
      temp: {
        max: data.daily.temperature_2m_max[idx + 1],
        min: data.daily.temperature_2m_min[idx + 1]
      },
      weather: [getWeatherDetails(data.daily.weather_code[idx + 1])]
    }))
  };
};

// 2. OpenWeatherMap Provider
export const getOpenWeatherData = async (lat, lon) => {
  const currentRes = await fetch(
    `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${OPENWEATHER_API_KEY}`
  );
  if (!currentRes.ok) throw new Error("OpenWeather Key Not Active or Invalid");
  const currentData = await currentRes.json();

  const forecastRes = await fetch(
    `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${OPENWEATHER_API_KEY}`
  );
  if (!forecastRes.ok) throw new Error("Failed to fetch OpenWeather forecast");
  const forecastData = await forecastRes.json();

  const dailyMap = {};
  forecastData.list.forEach((item) => {
    const dateStr = item.dt_txt.split(' ')[0];
    if (!dailyMap[dateStr]) {
      dailyMap[dateStr] = {
        dt: item.dt,
        temp: { max: item.main.temp_max, min: item.main.temp_min },
        weather: item.weather
      };
    } else {
      dailyMap[dateStr].temp.max = Math.max(dailyMap[dateStr].temp.max, item.main.temp_max);
      dailyMap[dateStr].temp.min = Math.min(dailyMap[dateStr].temp.min, item.main.temp_min);
    }
  });

  return {
    current: {
      dt: currentData.dt,
      temp: currentData.main.temp,
      feels_like: currentData.main.feels_like,
      humidity: currentData.main.humidity,
      pressure: currentData.main.pressure,
      wind_speed: currentData.wind.speed,
      visibility: currentData.visibility || 10000,
      uvi: 'N/A',
      dew_point: Math.round(currentData.main.temp - ((100 - currentData.main.humidity) / 5)),
      weather: currentData.weather
    },
    hourly: forecastData.list.map((item) => ({
      dt: item.dt,
      temp: item.main.temp,
      weather: item.weather
    })),
    daily: Object.values(dailyMap)
  };
};

// Weather Fetch Switcher
export const getWeatherData = async (lat, lon, provider = 'openmeteo') => {
  if (provider === 'openweather') {
    return await getOpenWeatherData(lat, lon);
  }
  return await getOpenMeteoData(lat, lon);
};

// Reverse Geocoding using free OpenStreetMap
export const getCityFromCoords = async (lat, lon) => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
    );
    const data = await response.json();
    return data.address.city || data.address.town || data.address.village || data.address.state || "Unknown Location";
  } catch (err) {
    return "Unknown Location";
  }
};

// Search Geocoding using free OpenStreetMap
export const getCoordsFromQuery = async (query) => {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`
  );
  const data = await response.json();
  if (data && data.length > 0) {
    return {
      name: data[0].display_name.split(',')[0],
      lat: parseFloat(data[0].lat),
      lon: parseFloat(data[0].lon)
    };
  }
  throw new Error("Location not found");
};

// Search Autocomplete Suggestions
export const getLocationSuggestions = async (query) => {
  if (!query || query.trim().length < 2) return [];
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`
    );
    const data = await response.json();
    return data.map((item) => ({
      name: item.display_name,
      shortName: item.display_name.split(',')[0],
      lat: parseFloat(item.lat),
      lon: parseFloat(item.lon)
    }));
  } catch (err) {
    return [];
  }
};

// Add to bottom of src/weatherService.js
export const getSkyImage = (description = '') => {
  const desc = description.toLowerCase();
  
  if (desc.includes('rain') || desc.includes('drizzle')) {
    return 'https://images.unsplash.com/photo-1519692933481-e162a57d6721?q=80&w=1000&auto=format&fit=crop'; // Rainy sky
  }
  if (desc.includes('snow')) {
    return 'https://images.unsplash.com/photo-1517299321529-639fecd1227b?q=80&w=1000&auto=format&fit=crop'; // Snowy sky
  }
  if (desc.includes('cloud')) {
    return 'https://images.unsplash.com/photo-1534088568595-a066f410bcda?q=80&w=1000&auto=format&fit=crop'; // Cloudy sky
  }
  if (desc.includes('thunder') || desc.includes('storm')) {
    return 'https://images.unsplash.com/photo-1605727216801-e27ce1d0cc28?q=80&w=1000&auto=format&fit=crop'; // Stormy sky
  }
  if (desc.includes('fog') || desc.includes('mist')) {
    return 'https://images.unsplash.com/photo-1487621167305-5d248087c724?q=80&w=1000&auto=format&fit=crop'; // Foggy sky
  }
  
  // Default: Sunny / Clear Sky
  return 'https://images.unsplash.com/photo-1601297183305-6df142704ea2?q=80&w=1000&auto=format&fit=crop';
};