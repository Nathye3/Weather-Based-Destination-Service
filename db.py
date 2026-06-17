# ============================================
#   DB.PY - Python Database Module
#   Weather-Based Destination Service
# ============================================

import os
import json
import mysql.connector
from mysql.connector import pooling
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv

load_dotenv()

DB_HOST     = os.getenv('DB_HOST', 'localhost')
DB_PORT     = int(os.getenv('DB_PORT', 3306))
DB_USER     = os.getenv('DB_USER', 'root')
DB_PASSWORD = os.getenv('DB_PASSWORD', '')
DB_NAME     = os.getenv('DB_NAME', 'weathergo_db')

_pool = None


def get_pool():
    if _pool is None:
        raise RuntimeError('Database pool not initialized. Call init_database() first.')
    return _pool


def _get_connection():
    return get_pool().get_connection()


def init_database():
    global _pool

    print('[*] Connecting to MySQL server to ensure database exists...')

    # 1. Connect without specifying a database to create it if needed
    conn = mysql.connector.connect(
        host=DB_HOST,
        port=DB_PORT,
        user=DB_USER,
        password=DB_PASSWORD
    )
    cursor = conn.cursor()
    cursor.execute(f'CREATE DATABASE IF NOT EXISTS `{DB_NAME}`')
    cursor.close()
    conn.close()

    print(f'[OK] Database "{DB_NAME}" verified/created.')

    # 2. Create connection pool
    _pool = pooling.MySQLConnectionPool(
        pool_name='weathergo_pool',
        pool_size=10,
        host=DB_HOST,
        port=DB_PORT,
        user=DB_USER,
        password=DB_PASSWORD,
        database=DB_NAME,
        autocommit=True
    )

    # 3. Create tables
    _create_tables()

    # 4. Seed data if empty
    _migrate_data_if_empty()


def _create_tables():
    print('[*] Verifying tables in database...')
    conn = _get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            name VARCHAR(100) NOT NULL,
            role VARCHAR(20) NOT NULL DEFAULT 'user',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB;
    """)

    cursor.execute("""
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
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS reviews (
            id INT AUTO_INCREMENT PRIMARY KEY,
            destination_id INT NOT NULL,
            user_id INT NOT NULL,
            comfort_rating INT NOT NULL,
            weather_condition VARCHAR(50) NOT NULL,
            review_text TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB;
    """)

    cursor.close()
    conn.close()
    print('[OK] Tables verified.')


def _migrate_data_if_empty():
    conn = _get_connection()
    cursor = conn.cursor(dictionary=True)

    # --- Users: delete and re-seed to ensure hash format is current ---
    print('[*] Initializing users table...')
    cursor.execute('DELETE FROM reviews')
    cursor.execute('DELETE FROM users')
    cursor.execute('ALTER TABLE users AUTO_INCREMENT = 1')
    base_dir = os.path.dirname(os.path.abspath(__file__))
    users_path = os.path.join(base_dir, 'data', 'users.json')
    users_inserted = 0

    if os.path.exists(users_path):
        try:
            with open(users_path, 'r', encoding='utf-8') as f:
                users_data = json.load(f)
            for u in users_data:
                # Re-hash with werkzeug (PBKDF2) regardless of original hash
                hashed = generate_password_hash(u.get('plainPassword', 'admin123'))
                cursor.execute(
                    'INSERT INTO users (username, password, name, role) VALUES (%s, %s, %s, %s)',
                    (u['username'], hashed, u['name'], u['role'])
                )
            users_inserted = len(users_data)
            print(f'[OK] Seeded {users_inserted} users.')
        except Exception as e:
            print(f'Error reading users.json: {e}')

    if users_inserted == 0:
        hashed = generate_password_hash('admin123')
        cursor.execute(
            'INSERT INTO users (username, password, name, role) VALUES (%s, %s, %s, %s)',
            ('admin', hashed, 'Administrator', 'admin')
        )
        print('[OK] Default admin account created (admin/admin123).')

    # --- Destinations ---
    cursor.execute('SELECT COUNT(*) as count FROM destinations')
    row = cursor.fetchone()
    if row['count'] == 0:
        print('[*] Initializing destinations table with pre-configured data...')
        base_dir = os.path.dirname(os.path.abspath(__file__))
        dest_path = os.path.join(base_dir, 'data', 'destinations.json')

        if os.path.exists(dest_path):
            try:
                with open(dest_path, 'r', encoding='utf-8') as f:
                    file_content = json.load(f)
                dests = file_content.get('destinations', [])
                for d in dests:
                    cursor.execute(
                        """INSERT INTO destinations
                           (id, name, location, lat, lng, description, image, rating,
                            budget, budgetValue, distance, weatherTag, category,
                            activities, openHours, bestTime)
                           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
                        (
                            d.get('id'),
                            d['name'],
                            d['location'],
                            d['lat'],
                            d['lng'],
                            d.get('description', ''),
                            d.get('image', 'assets/images/beach.png'),
                            d.get('rating', 4.0),
                            d.get('budget', 'Free'),
                            d.get('budgetValue', 0),
                            d.get('distance', 0),
                            d.get('weatherTag', 'sunny'),
                            d.get('category', 'nature'),
                            json.dumps(d.get('activities', [])),
                            d.get('openHours', '24 Hours'),
                            d.get('bestTime', 'All Year')
                        )
                    )
                print(f'[OK] Migrated {len(dests)} destinations from destinations.json.')
            except Exception as e:
                print(f'Error reading destinations.json: {e}')
        else:
            print('[WARN] No destinations.json found to migrate.')

    cursor.close()
    conn.close()
