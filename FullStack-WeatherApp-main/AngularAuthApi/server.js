// Node.js Express Backend - MySQL Version
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = 5260;
const SECRET_KEY = 'Yhis is my top secret key for token';

// Middleware
app.use(cors({ origin: 'http://localhost:4200', credentials: true }));
app.use(express.json());

// MySQL Database Configuration
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'weatherapi'
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Initialize database tables
const initDatabase = async () => {
  try {
    const conn = await pool.getConnection();
    
    // Create user_profile table
    await conn.query(`
      CREATE TABLE IF NOT EXISTS user_profile (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL UNIQUE,
        bio VARCHAR(500),
        avatar_url VARCHAR(255),
        phone VARCHAR(20),
        location VARCHAR(100),
        theme VARCHAR(20) DEFAULT 'light',
        notifications_enabled BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    
    // Create city_history table
    await conn.query(`
      CREATE TABLE IF NOT EXISTS city_history (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        city VARCHAR(100) NOT NULL,
        country VARCHAR(100),
        latitude DECIMAL(10, 8),
        longitude DECIMAL(11, 8),
        search_count INT DEFAULT 1,
        last_searched TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user_city (user_id, city)
      )
    `);
    
    // Create favorites table
    await conn.query(`
      CREATE TABLE IF NOT EXISTS favorites (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        city VARCHAR(100) NOT NULL,
        country VARCHAR(100),
        latitude DECIMAL(10, 8),
        longitude DECIMAL(11, 8),
        added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_city (user_id, city)
      )
    `);
    
    // Create weather_alerts table
    await conn.query(`
      CREATE TABLE IF NOT EXISTS weather_alerts (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        city VARCHAR(100) NOT NULL,
        alert_type VARCHAR(50),
alert_condition VARCHAR(100),
        threshold_value FLOAT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user_alerts (user_id)
      )
    `);
    
    console.log('✅ Database tables initialized');
    conn.release();
  } catch (err) {
    console.log('⚠️  Database initialization note:', err.message);
  }
};

// Test connection and initialize DB
pool.getConnection()
  .then(conn => {
    console.log('✅ Connected to MySQL');
    conn.release();
    initDatabase();
  })
  .catch(err => {
    console.log('❌ MySQL connection failed:', err.message);
  });

// ==================== ROUTES ====================

// POST /api/User/register
app.post('/api/User/register', async (req, res) => {
  try {
    const { username, email, password, firstName, lastName } = req.body;
    
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email and password are required' });
    }
    
    // Check if email exists
    const [emailCheck] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (emailCheck.length > 0) {
      return res.status(400).json({ message: 'Email Already Exist' });
    }
    
    // Check if username exists
    const [userCheck] = await pool.query('SELECT id FROM users WHERE username = ?', [username]);
    if (userCheck.length > 0) {
      return res.status(400).json({ message: 'Username Already Exist' });
    }
    
    // Password strength check
    if (password.length < 8) {
      return res.status(400).json({ message: 'Minimum password length should be 8' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Insert user  
    await pool.query(
      'INSERT INTO users (username, email, password, role, firstName, lastName) VALUES (?, ?, ?, ?, ?, ?)',
      [username, email, hashedPassword, 'User', firstName || '', lastName || '']
    );
    
    res.json({ message: 'User Registered' });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/User/authenticate (Login)
app.post('/api/User/authenticate', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }
    
    // Find user
    const [users] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    const user = users[0];
    
    if (!user) {
      return res.status(404).json({ message: 'User Not Found!' });
    }
    
    // Verify password
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Create JWT token
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: user.role, 
        name: user.username 
      },
      SECRET_KEY,
      { expiresIn: '1d' }
    );
    
    // Return with uppercase field names as Angular expects!
    res.json({ 
      token: token, 
      Role: user.role, 
      Message: 'Login Success!' 
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: err.message });
  }
});

// GET /api/User/Users
app.get('/api/User/Users', async (req, res) => {
  try {
    const [users] = await pool.query('SELECT id, username, email, role FROM users');
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/User/ToggleRole
app.post('/api/User/ToggleRole', async (req, res) => {
  try {
    const { username } = req.body;
    
    const [users] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    const user = users[0];
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const newRole = user.role === 'User' ? 'None' : 'User';
    await pool.query('UPDATE users SET role = ? WHERE username = ?', [newRole, username]);
    
    res.json({ message: `The role has been toggled to ${newRole}` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/User/Weather (Track weather searches)
app.post('/api/User/Weather', async (req, res) => {
  try {
    const { city } = req.body;
    
    const [existing] = await pool.query('SELECT * FROM weatherdata WHERE city = ?', [city]);
    
    if (existing.length > 0) {
      await pool.query('UPDATE weatherdata SET retrievalCount = ? WHERE city = ?', [existing[0].retrievalCount + 1, city]);
    } else {
      await pool.query('INSERT INTO weatherdata (city, retrievalCount) VALUES (?, ?)', [city, 1]);
    }
    
    res.json({ message: 'Weather data tracked' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/User/WeatherLog
app.get('/api/User/WeatherLog', async (req, res) => {
  try {
    const [data] = await pool.query('SELECT * FROM weatherdata');
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==================== Weather History Routes ====================

// GET /api/Weather/all
app.get('/api/Weather/all', async (req, res) => {
  try {
    const [data] = await pool.query('SELECT * FROM weatherhistory ORDER BY date DESC');
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/Weather/city
app.get('/api/Weather/city', async (req, res) => {
  try {
    const city = req.query.city;
    if (!city) {
      return res.status(400).json({ message: 'City is required' });
    }
    
    const [data] = await pool.query(
      'SELECT * FROM weatherhistory WHERE city = ? ORDER BY date DESC LIMIT 7',
      [city]
    );
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/Weather/save
app.post('/api/Weather/save', async (req, res) => {
  try {
    const { City, Temperature, Description, Humidity, WindSpeed, Date } = req.body;
    
    await pool.query(
      'INSERT INTO weatherhistory (city, temperature, description, humidity, windSpeed, date) VALUES (?, ?, ?, ?, ?, ?)',
      [City, Temperature, Description, Humidity, WindSpeed, Date]
    );
    
    res.json({ message: 'Weather data saved successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==================== NEW FEATURES - USER PROFILE ====================

// GET /api/Profile/user/:userId
app.get('/api/Profile/user/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    
    const [profiles] = await pool.query(
      'SELECT * FROM user_profile WHERE user_id = ?',
      [userId]
    );
    
    if (profiles.length === 0) {
      // Create default profile if not exists
      await pool.query(
        'INSERT INTO user_profile (user_id, theme) VALUES (?, ?)',
        [userId, 'light']
      );
      const [newProfile] = await pool.query(
        'SELECT * FROM user_profile WHERE user_id = ?',
        [userId]
      );
      return res.json(newProfile[0]);
    }
    
    res.json(profiles[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/Profile/update/:userId
app.put('/api/Profile/update/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const { bio, avatar_url, phone, location, theme, notifications_enabled } = req.body;
    
    await pool.query(
      'UPDATE user_profile SET bio = ?, avatar_url = ?, phone = ?, location = ?, theme = ?, notifications_enabled = ? WHERE user_id = ?',
      [bio, avatar_url, phone, location, theme, notifications_enabled, userId]
    );
    
    res.json({ message: 'Profile updated successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==================== NEW FEATURES - FAVORITES ====================

// GET /api/Favorites/:userId
app.get('/api/Favorites/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    
    const [favorites] = await pool.query(
      'SELECT * FROM favorites WHERE user_id = ? ORDER BY added_at DESC',
      [userId]
    );
    
    res.json(favorites);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/Favorites/add
app.post('/api/Favorites/add', async (req, res) => {
  try {
    const { user_id, city, country, latitude, longitude } = req.body;
    
    if (!user_id || !city) {
      return res.status(400).json({ message: 'User ID and city are required' });
    }
    
    await pool.query(
      'INSERT INTO favorites (user_id, city, country, latitude, longitude) VALUES (?, ?, ?, ?, ?)',
      [user_id, city, country, latitude, longitude]
    );
    
    res.json({ message: 'City added to favorites' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'City already in favorites' });
    }
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/Favorites/remove/:favoriteId
app.delete('/api/Favorites/remove/:favoriteId', async (req, res) => {
  try {
    const favoriteId = req.params.favoriteId;
    
    await pool.query('DELETE FROM favorites WHERE id = ?', [favoriteId]);
    
    res.json({ message: 'City removed from favorites' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==================== NEW FEATURES - CITY HISTORY ====================

// GET /api/History/:userId
app.get('/api/History/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    
    const [history] = await pool.query(
      'SELECT * FROM city_history WHERE user_id = ? ORDER BY last_searched DESC',
      [userId]
    );
    
    res.json(history);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/History/add
app.post('/api/History/add', async (req, res) => {
  try {
    const { user_id, city, country, latitude, longitude } = req.body;
    
    if (!user_id || !city) {
      return res.status(400).json({ message: 'User ID and city are required' });
    }
    
    // Check if city already exists in history
    const [existing] = await pool.query(
      'SELECT * FROM city_history WHERE user_id = ? AND city = ?',
      [user_id, city]
    );
    
    if (existing.length > 0) {
      // Update search count and timestamp
      await pool.query(
        'UPDATE city_history SET search_count = search_count + 1, last_searched = CURRENT_TIMESTAMP WHERE id = ?',
        [existing[0].id]
      );
    } else {
      // Insert new history record
      await pool.query(
        'INSERT INTO city_history (user_id, city, country, latitude, longitude) VALUES (?, ?, ?, ?, ?)',
        [user_id, city, country, latitude, longitude]
      );
    }
    
    res.json({ message: 'City history updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/History/remove/:historyId
app.delete('/api/History/remove/:historyId', async (req, res) => {
  try {
    const historyId = req.params.historyId;
    
    await pool.query('DELETE FROM city_history WHERE id = ?', [historyId]);
    
    res.json({ message: 'History item removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==================== NEW FEATURES - WEATHER ALERTS ====================

// GET /api/Alerts/:userId
app.get('/api/Alerts/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    
    const [alerts] = await pool.query(
      'SELECT * FROM weather_alerts WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/Alerts/create
app.post('/api/Alerts/create', async (req, res) => {
  try {
    const { user_id, city, alert_type, condition, threshold_value } = req.body;
    
    if (!user_id || !city || !alert_type) {
      return res.status(400).json({ message: 'User ID, city, and alert type are required' });
    }
    
    await pool.query(
'INSERT INTO weather_alerts (user_id, city, alert_type, alert_condition, threshold_value) VALUES (?, ?, ?, ?, ?)',
      [user_id, city, alert_type, condition, threshold_value]
    );
    
    res.json({ message: 'Alert created successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/Alerts/update/:alertId
app.put('/api/Alerts/update/:alertId', async (req, res) => {
  try {
    const alertId = req.params.alertId;
    const { is_active, threshold_value } = req.body;
    
    await pool.query(
      'UPDATE weather_alerts SET is_active = ?, threshold_value = ? WHERE id = ?',
      [is_active, threshold_value, alertId]
    );
    
    res.json({ message: 'Alert updated successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/Alerts/remove/:alertId
app.delete('/api/Alerts/remove/:alertId', async (req, res) => {
  try {
    const alertId = req.params.alertId;
    
    await pool.query('DELETE FROM weather_alerts WHERE id = ?', [alertId]);
    
    res.json({ message: 'Alert removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==================== ADMIN DASHBOARD ====================

// GET /api/Admin/stats
app.get('/api/Admin/stats', async (req, res) => {
  try {
    // Get user count
    const [userCount] = await pool.query('SELECT COUNT(*) as count FROM users');
    
    // Get total searches
    const [searchCount] = await pool.query('SELECT COUNT(*) as count FROM city_history');
    
    // Get total weather records
    const [weatherCount] = await pool.query('SELECT COUNT(*) as count FROM weatherhistory');
    
    // Get active alerts
    const [alertCount] = await pool.query('SELECT COUNT(*) as count FROM weather_alerts WHERE is_active = true');
    
    res.json({
      totalUsers: userCount[0].count,
      totalSearches: searchCount[0].count,
      totalWeatherRecords: weatherCount[0].count,
      activeAlerts: alertCount[0].count
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/Admin/users-detailed
app.get('/api/Admin/users-detailed', async (req, res) => {
  try {
    const [users] = await pool.query(`
      SELECT 
        u.id, 
        u.username, 
        u.email, 
        u.role, 
        u.firstName, 
        u.lastName,
        COUNT(DISTINCT ch.id) as total_searches,
        COUNT(DISTINCT f.id) as total_favorites
      FROM users u
      LEFT JOIN city_history ch ON u.id = ch.user_id
      LEFT JOIN favorites f ON u.id = f.user_id
      GROUP BY u.id
      ORDER BY u.id DESC
    `);
    
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
