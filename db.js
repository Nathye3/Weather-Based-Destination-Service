const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

require('dotenv').config();

const {
  DB_HOST = 'localhost',
  DB_PORT = 3306,
  DB_USER = 'root',
  DB_PASSWORD = '',
  DB_NAME = 'weathergo_db'
} = process.env;

let pool = null;

async function initDatabase() {
  console.log('🔄 Connecting to MySQL server to ensure database exists...');
  
  try {
    // 1. Connect without database name first
    const connection = await mysql.createConnection({
      host: DB_HOST,
      port: Number(DB_PORT),
      user: DB_USER,
      password: DB_PASSWORD
    });

    // 2. Create database if it doesn't exist
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``);
    await connection.end();

    console.log(`✅ Database "${DB_NAME}" verified/created.`);

    // 3. Create the connection pool with the database specified
    pool = mysql.createPool({
      host: DB_HOST,
      port: Number(DB_PORT),
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    // 4. Create tables if they don't exist
    await createTables();

    // 5. Migrate data if empty
    await migrateDataIfEmpty();
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    throw error;
  }
}

async function createTables() {
  console.log('⚙️ Verifying tables in database...');

  // Users Table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(50) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      name VARCHAR(100) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'user',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;
  `);

  // Destinations Table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS destinations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      location VARCHAR(150) NOT NULL,
      lat DOUBLE NOT NULL,
      lng DOUBLE NOT NULL,
      description TEXT,
      image VARCHAR(255) DEFAULT 'assets/images/beach.png',
      rating DOUBLE DEFAULT 4.0,
      budget VARCHAR(50) DEFAULT 'Free',
      budgetValue INT DEFAULT 0,
      distance DOUBLE DEFAULT 0,
      weatherTag VARCHAR(50) DEFAULT 'sunny',
      category VARCHAR(50) DEFAULT 'nature',
      activities JSON,
      openHours VARCHAR(100) DEFAULT '24 Hours',
      bestTime VARCHAR(100) DEFAULT 'All Year',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;
  `);

  console.log('✅ Tables verified.');
}

async function migrateDataIfEmpty() {
  // Check if users table is empty
  const [users] = await pool.query('SELECT COUNT(*) as count FROM users');
  if (users[0].count === 0) {
    console.log('👥 Initializing users table with admin account...');
    
    // Read from users.json if exists
    const usersJsonPath = path.join(__dirname, 'data', 'users.json');
    let usersToInsert = [];
    if (fs.existsSync(usersJsonPath)) {
      try {
        usersToInsert = JSON.parse(fs.readFileSync(usersJsonPath, 'utf8'));
      } catch (e) {
        console.error('Error reading users.json:', e);
      }
    }

    if (usersToInsert.length > 0) {
      for (const u of usersToInsert) {
        await pool.query(
          'INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)',
          [u.username, u.password, u.name, u.role]
        );
      }
      console.log(`✅ Migrated ${usersToInsert.length} users from users.json.`);
    } else {
      // Default fallback
      const salt = bcrypt.genSaltSync(10);
      const hashedPassword = bcrypt.hashSync('admin123', salt);
      await pool.query(
        'INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)',
        ['admin', hashedPassword, 'Administrator', 'admin']
      );
      console.log('✅ Default admin account created (admin/admin123).');
    }
  }

  // Check if destinations table is empty
  const [destinations] = await pool.query('SELECT COUNT(*) as count FROM destinations');
  if (destinations[0].count === 0) {
    console.log('📍 Initializing destinations table with pre-configured data...');
    
    const destJsonPath = path.join(__dirname, 'data', 'destinations.json');
    let destsToInsert = [];
    if (fs.existsSync(destJsonPath)) {
      try {
        const fileContent = JSON.parse(fs.readFileSync(destJsonPath, 'utf8'));
        destsToInsert = fileContent.destinations || [];
      } catch (e) {
        console.error('Error reading destinations.json:', e);
      }
    }

    if (destsToInsert.length > 0) {
      for (const d of destsToInsert) {
        await pool.query(
          `INSERT INTO destinations 
           (id, name, location, lat, lng, description, image, rating, budget, budgetValue, distance, weatherTag, category, activities, openHours, bestTime) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            d.id,
            d.name,
            d.location,
            d.lat,
            d.lng,
            d.description,
            d.image,
            d.rating,
            d.budget,
            d.budgetValue,
            d.distance || 0,
            d.weatherTag,
            d.category,
            JSON.stringify(d.activities),
            d.openHours,
            d.bestTime
          ]
        );
      }
      console.log(`✅ Migrated ${destsToInsert.length} destinations from destinations.json.`);
    } else {
      console.log('⚠️ No destinations.json found to migrate.');
    }
  }
}

function getPool() {
  if (!pool) {
    throw new Error('Database pool not initialized. Call initDatabase() first.');
  }
  return pool;
}

module.exports = {
  initDatabase,
  getPool
};
