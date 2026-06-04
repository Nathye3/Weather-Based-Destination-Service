/* ============================================
   SERVER.JS - Node.js Backend Server
   Weather-Based Destination Service
   ============================================ */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { initDatabase, getPool } = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8000;
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_12345';

// Middleware
app.use(cors());
app.use(express.json());

// Serve Static Files from current directory with cache disabled
app.use(express.static(__dirname, {
  setHeaders: (res, filePath) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
}));

// Helper: check if OpenWeatherMap API key is set
function isApiKeyConfigured() {
  const key = process.env.WEATHER_API_KEY;
  return key && key !== 'YOUR_OPENWEATHER_API_KEY_HERE' && key.trim().length > 0;
}

/* ==========================================================================
   AUTHENTICATION ENDPOINTS
   ========================================================================== */

// Middleware: Authenticate JWT
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
  });
}

// Middleware: Authenticate Admin Only
function requireAdmin(req, res, next) {
  authenticateToken(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  });
}

// Login
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const db = getPool();
    const [rows] = await db.query('SELECT * FROM users WHERE LOWER(username) = ?', [username.toLowerCase()]);
    
    if (rows.length === 0) {
      return res.status(400).json({ error: 'Invalid username or password' });
    }

    const user = rows[0];
    if (!bcrypt.compareSync(password, user.password)) {
      return res.status(400).json({ error: 'Invalid username or password' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, username: user.username, role: user.role, name: user.name }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Register (Regular User)
app.post('/api/auth/register', async (req, res) => {
  const { username, password, name } = req.body;
  if (!username || !password || !name) {
    return res.status(400).json({ error: 'Username, password and name are required' });
  }

  try {
    const db = getPool();
    const [exists] = await db.query('SELECT id FROM users WHERE LOWER(username) = ?', [username.toLowerCase()]);

    if (exists.length > 0) {
      return res.status(400).json({ error: 'Username is already taken' });
    }

    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(password, salt);
    
    const [result] = await db.query(
      'INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)',
      [username.toLowerCase(), hashedPassword, name, 'user']
    );

    const newUserId = result.insertId;
    const token = jwt.sign(
      { id: newUserId, username: username.toLowerCase(), role: 'user', name },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Registration successful',
      token,
      user: { id: newUserId, username: username.toLowerCase(), role: 'user', name }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// Get current user info
app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});


/* ==========================================================================
   WEATHER PROXY ENDPOINTS
   ========================================================================== */

// Helper to fetch JSON safely
async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`External API returned status ${response.status}`);
  }
  return response.json();
}

// Current Weather Proxy
app.get('/api/weather/city', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'City name (q) parameter is required' });

  if (!isApiKeyConfigured()) {
    console.log(`Using DEMO weather fallback for city: ${q}`);
    return res.json(generateDemoWeather(q));
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(q)}&units=metric&appid=${process.env.WEATHER_API_KEY}`;
    const data = await fetchJson(url);
    res.json(data);
  } catch (err) {
    console.error(`Error proxying weather for city "${q}":`, err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/weather/coords', async (req, res) => {
  const { lat, lon } = req.query;
  if (!lat || !lon) return res.status(400).json({ error: 'Latitude (lat) and longitude (lon) are required' });

  if (!isApiKeyConfigured()) {
    console.log(`Using DEMO weather fallback for coords: ${lat}, ${lon}`);
    return res.json(generateDemoWeather(`Coords ${lat}, ${lon}`));
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${process.env.WEATHER_API_KEY}`;
    const data = await fetchJson(url);
    res.json(data);
  } catch (err) {
    console.error(`Error proxying weather for coords ${lat}, ${lon}:`, err.message);
    res.status(500).json({ error: err.message });
  }
});

// Forecast Proxy
app.get('/api/weather/forecast', async (req, res) => {
  const { lat, lon } = req.query;
  if (!lat || !lon) return res.status(400).json({ error: 'Latitude (lat) and longitude (lon) are required' });

  if (!isApiKeyConfigured()) {
    return res.json(generateDemoForecast());
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${process.env.WEATHER_API_KEY}`;
    const data = await fetchJson(url);
    res.json(data);
  } catch (err) {
    console.error(`Error proxying forecast:`, err.message);
    res.status(500).json({ error: err.message });
  }
});

// Air Pollution / Quality Proxy
app.get('/api/weather/air_quality', async (req, res) => {
  const { lat, lon } = req.query;
  if (!lat || !lon) return res.status(400).json({ error: 'Latitude (lat) and longitude (lon) are required' });

  if (!isApiKeyConfigured()) {
    return res.json({
      list: [{
        main: { aqi: Math.floor(Math.random() * 3) + 1 }
      }]
    });
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${process.env.WEATHER_API_KEY}`;
    const data = await fetchJson(url);
    res.json(data);
  } catch (err) {
    console.error(`Error proxying air quality:`, err.message);
    res.status(500).json({ error: err.message });
  }
});


/* ==========================================================================
   DESTINATIONS CRUD ENDPOINTS
   ========================================================================== */

// Get all destinations
app.get('/api/destinations', async (req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query('SELECT * FROM destinations');
    
    // Parse the activities column from JSON string to array/object for each row
    const destinations = rows.map(dest => {
      let activities = [];
      if (dest.activities) {
        try {
          activities = typeof dest.activities === 'string' ? JSON.parse(dest.activities) : dest.activities;
        } catch (e) {
          console.error(`Error parsing activities for ID ${dest.id}:`, e);
        }
      }
      return {
        ...dest,
        activities
      };
    });
    
    res.json({ destinations });
  } catch (error) {
    console.error('Error fetching destinations:', error);
    res.status(500).json({ error: 'Failed to read destinations data' });
  }
});

// Create new destination (Admin Only)
app.post('/api/destinations', requireAdmin, async (req, res) => {
  const newDest = req.body;
  
  if (!newDest.name || !newDest.location || newDest.lat === undefined || newDest.lng === undefined) {
    return res.status(400).json({ error: 'Name, location, lat, and lng are required fields' });
  }

  try {
    const db = getPool();
    
    const activities = Array.isArray(newDest.activities) ? newDest.activities : [];
    
    const [result] = await db.query(
      `INSERT INTO destinations 
       (name, location, lat, lng, description, image, rating, budget, budgetValue, distance, weatherTag, category, activities, openHours, bestTime) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newDest.name,
        newDest.location,
        Number(newDest.lat),
        Number(newDest.lng),
        newDest.description || '',
        newDest.image || 'assets/images/beach.png',
        Number(newDest.rating) || 4.0,
        newDest.budget || 'Free',
        Number(newDest.budgetValue) || 0,
        Number(newDest.distance) || 0,
        newDest.weatherTag || 'sunny',
        newDest.category || 'nature',
        JSON.stringify(activities),
        newDest.openHours || '24 Hours',
        newDest.bestTime || 'All Year'
      ]
    );

    const addedDest = {
      id: result.insertId,
      name: newDest.name,
      location: newDest.location,
      lat: Number(newDest.lat),
      lng: Number(newDest.lng),
      description: newDest.description || '',
      image: newDest.image || 'assets/images/beach.png',
      rating: Number(newDest.rating) || 4.0,
      budget: newDest.budget || 'Free',
      budgetValue: Number(newDest.budgetValue) || 0,
      distance: Number(newDest.distance) || 0,
      weatherTag: newDest.weatherTag || 'sunny',
      category: newDest.category || 'nature',
      activities: activities,
      openHours: newDest.openHours || '24 Hours',
      bestTime: newDest.bestTime || 'All Year'
    };

    res.status(201).json({ message: 'Destination created successfully', destination: addedDest });
  } catch (error) {
    console.error('Error creating destination:', error);
    res.status(500).json({ error: 'Failed to save destination' });
  }
});

// Update existing destination (Admin Only)
app.put('/api/destinations/:id', requireAdmin, async (req, res) => {
  const destId = Number(req.params.id);
  const updatedData = req.body;

  try {
    const db = getPool();
    const [rows] = await db.query('SELECT * FROM destinations WHERE id = ?', [destId]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Destination not found' });
    }

    const existing = rows[0];
    let activities = existing.activities;
    if (updatedData.activities !== undefined) {
      activities = Array.isArray(updatedData.activities) ? updatedData.activities : [];
    } else if (typeof activities === 'string') {
      try {
        activities = JSON.parse(activities);
      } catch (e) {
        activities = [];
      }
    }

    const merged = {
      name: updatedData.name !== undefined ? updatedData.name : existing.name,
      location: updatedData.location !== undefined ? updatedData.location : existing.location,
      lat: updatedData.lat !== undefined ? Number(updatedData.lat) : existing.lat,
      lng: updatedData.lng !== undefined ? Number(updatedData.lng) : existing.lng,
      description: updatedData.description !== undefined ? updatedData.description : existing.description,
      image: updatedData.image !== undefined ? updatedData.image : existing.image,
      rating: updatedData.rating !== undefined ? Number(updatedData.rating) : existing.rating,
      budget: updatedData.budget !== undefined ? updatedData.budget : existing.budget,
      budgetValue: updatedData.budgetValue !== undefined ? Number(updatedData.budgetValue) : existing.budgetValue,
      weatherTag: updatedData.weatherTag !== undefined ? updatedData.weatherTag : existing.weatherTag,
      category: updatedData.category !== undefined ? updatedData.category : existing.category,
      activities: JSON.stringify(activities),
      openHours: updatedData.openHours !== undefined ? updatedData.openHours : existing.openHours,
      bestTime: updatedData.bestTime !== undefined ? updatedData.bestTime : existing.bestTime
    };

    await db.query(
      `UPDATE destinations SET 
       name = ?, location = ?, lat = ?, lng = ?, description = ?, image = ?, 
       rating = ?, budget = ?, budgetValue = ?, weatherTag = ?, category = ?, 
       activities = ?, openHours = ?, bestTime = ? 
       WHERE id = ?`,
      [
        merged.name,
        merged.location,
        merged.lat,
        merged.lng,
        merged.description,
        merged.image,
        merged.rating,
        merged.budget,
        merged.budgetValue,
        merged.weatherTag,
        merged.category,
        merged.activities,
        merged.openHours,
        merged.bestTime,
        destId
      ]
    );

    res.json({
      message: 'Destination updated successfully',
      destination: {
        id: destId,
        ...merged,
        activities: JSON.parse(merged.activities)
      }
    });
  } catch (error) {
    console.error('Error updating destination:', error);
    res.status(500).json({ error: 'Failed to update destination' });
  }
});

// Delete destination (Admin Only)
app.delete('/api/destinations/:id', requireAdmin, async (req, res) => {
  const destId = Number(req.params.id);

  try {
    const db = getPool();
    const [result] = await db.query('DELETE FROM destinations WHERE id = ?', [destId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Destination not found' });
    }

    res.json({ message: 'Destination deleted successfully', id: destId });
  } catch (error) {
    console.error('Error deleting destination:', error);
    res.status(500).json({ error: 'Failed to delete destination' });
  }
});


/* ==========================================================================
   DEMO FALLBACK IMPLEMENTATION (matches original frontend logic)
   ========================================================================== */

function generateDemoWeather(cityName) {
  const conditions = [
    { id: 800, main: 'Clear', description: 'clear sky', icon: '01d' },
    { id: 801, main: 'Clouds', description: 'few clouds', icon: '02d' },
    { id: 802, main: 'Clouds', description: 'scattered clouds', icon: '03d' },
    { id: 500, main: 'Rain', description: 'light rain', icon: '10d' },
    { id: 501, main: 'Rain', description: 'moderate rain', icon: '10d' }
  ];

  const randomCondition = conditions[Math.floor(Math.random() * conditions.length)];
  const temp = Math.round(25 + Math.random() * 10);
  const now = Math.floor(Date.now() / 1000);

  return {
    name: cityName,
    sys: {
      country: 'ID',
      sunrise: now - 21600,
      sunset: now + 21600
    },
    coord: { lat: -6.2088, lon: 106.8456 },
    main: {
      temp: temp,
      feels_like: temp + 2,
      humidity: Math.round(60 + Math.random() * 30),
      pressure: 1013
    },
    weather: [randomCondition],
    wind: {
      speed: Math.round(Math.random() * 10 * 10) / 10,
      deg: Math.round(Math.random() * 360)
    },
    clouds: { all: Math.round(Math.random() * 100) },
    visibility: 10000,
    dt: now
  };
}

function generateDemoForecast() {
  const forecasts = [];
  const now = Math.floor(Date.now() / 1000);
  const icons = ['01d', '02d', '03d', '04d', '09d', '10d'];
  const descs = ['clear sky', 'few clouds', 'scattered clouds', 'overcast clouds', 'shower rain', 'light rain'];

  for (let i = 0; i < 40; i++) {
    const idx = Math.floor(Math.random() * icons.length);
    const tempBase = 26 + Math.random() * 8;
    forecasts.push({
      dt: now + i * 10800,
      main: {
        temp: Math.round(tempBase * 10) / 10,
        temp_min: Math.round((tempBase - 2) * 10) / 10,
        temp_max: Math.round((tempBase + 2) * 10) / 10,
        humidity: Math.round(60 + Math.random() * 30)
      },
      weather: [{
        id: 800 + idx,
        main: idx < 2 ? 'Clear' : idx < 4 ? 'Clouds' : 'Rain',
        description: descs[idx],
        icon: icons[idx]
      }],
      wind: { speed: Math.round(Math.random() * 10 * 10) / 10 },
      pop: Math.round(Math.random() * 100) / 100,
      dt_txt: new Date((now + i * 10800) * 1000).toISOString().slice(0, 19).replace('T', ' ')
    });
  }

  return { list: forecasts };
}


// Start Server
async function startServer() {
  try {
    // Initialize MySQL Database first
    await initDatabase();

    app.listen(PORT, () => {
      console.log(`==================================================`);
      console.log(`🚀 WeatherGo server running at http://localhost:${PORT}`);
      console.log(`📁 Serving static assets from workspace directory`);
      console.log(`🔑 Key configured: ${isApiKeyConfigured() ? 'Yes (Real Weather)' : 'No (Simulated/Demo Mode)'}`);
      console.log(`==================================================`);
    });
  } catch (error) {
    console.error('❌ Failed to start server due to database initialization failure:', error.message);
    process.exit(1);
  }
}

startServer();
