# ============================================
#   SERVER.PY - Python Flask Backend Server
#   Weather-Based Destination Service
# ============================================

import os
import json
import math
import time
import random
import requests
import jwt
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timezone, timedelta
from functools import wraps

from flask import Flask, request, jsonify, send_from_directory, abort
from flask_cors import CORS
from dotenv import load_dotenv

from db import init_database, get_pool

load_dotenv()

app = Flask(__name__, static_folder='.', static_url_path='')
CORS(app)

PORT       = int(os.getenv('PORT', 8000))
JWT_SECRET = os.getenv('JWT_SECRET', 'super_secret_jwt_key_12345')
BASE_DIR   = os.path.dirname(os.path.abspath(__file__))


# ─── Disable caching for all responses ───────────────────────────────────────
@app.after_request
def no_cache(response):
    response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, proxy-revalidate'
    response.headers['Pragma']        = 'no-cache'
    response.headers['Expires']       = '0'
    return response


# ─── Static File Serving ─────────────────────────────────────────────────────
@app.route('/')
def serve_index():
    return send_from_directory(BASE_DIR, 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    full_path = os.path.join(BASE_DIR, filename)
    if os.path.isfile(full_path):
        return send_from_directory(BASE_DIR, filename)
    abort(404)


# ─── Helpers ─────────────────────────────────────────────────────────────────
def is_api_key_configured():
    key = os.getenv('WEATHER_API_KEY', '')
    return key and key != 'YOUR_OPENWEATHER_API_KEY_HERE' and key.strip()


def fetch_json(url):
    resp = requests.get(url, timeout=10)
    resp.raise_for_status()
    return resp.json()


# ─── JWT Auth Middleware ──────────────────────────────────────────────────────
def authenticate_token(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization', '')
        parts = auth_header.split(' ')
        if len(parts) != 2 or parts[0].lower() != 'bearer':
            return jsonify({'error': 'Access token required'}), 401
        token = parts[1]
        try:
            payload = jwt.decode(token, JWT_SECRET, algorithms=['HS256'])
            request.current_user = payload
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Invalid or expired token'}), 403
        except jwt.InvalidTokenError:
            return jsonify({'error': 'Invalid or expired token'}), 403
        return f(*args, **kwargs)
    return decorated


def require_admin(f):
    @wraps(f)
    @authenticate_token
    def decorated(*args, **kwargs):
        if request.current_user.get('role') != 'admin':
            return jsonify({'error': 'Admin access required'}), 403
        return f(*args, **kwargs)
    return decorated


# =============================================================================
#  AUTHENTICATION ENDPOINTS
# =============================================================================

@app.route('/api/auth/login', methods=['POST'])
def login():
    data     = request.get_json() or {}
    username = data.get('username', '').strip()
    password = data.get('password', '')

    if not username or not password:
        return jsonify({'error': 'Username and password are required'}), 400

    try:
        conn   = get_pool().get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute('SELECT * FROM users WHERE LOWER(username) = %s', (username.lower(),))
        user = cursor.fetchone()
        cursor.close()
        conn.close()

        if not user:
            return jsonify({'error': 'Invalid username or password'}), 400

        if not check_password_hash(user['password'], password):
            return jsonify({'error': 'Invalid username or password'}), 400

        token = jwt.encode(
            {
                'id':       user['id'],
                'username': user['username'],
                'role':     user['role'],
                'name':     user['name'],
                'exp':      datetime.now(tz=timezone.utc) + timedelta(hours=24)
            },
            JWT_SECRET,
            algorithm='HS256'
        )

        return jsonify({
            'message': 'Login successful',
            'token':   token,
            'user':    {'id': user['id'], 'username': user['username'], 'role': user['role'], 'name': user['name']}
        })
    except Exception as e:
        print('Login error:', e)
        return jsonify({'error': 'Server error during login'}), 500


@app.route('/api/auth/register', methods=['POST'])
def register():
    data     = request.get_json() or {}
    username = data.get('username', '').strip()
    password = data.get('password', '')
    name     = data.get('name', '').strip()

    if not username or not password or not name:
        return jsonify({'error': 'Username, password and name are required'}), 400

    try:
        conn   = get_pool().get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute('SELECT id FROM users WHERE LOWER(username) = %s', (username.lower(),))
        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({'error': 'Username is already taken'}), 400

        hashed = generate_password_hash(password)
        cursor.execute(
            'INSERT INTO users (username, password, name, role) VALUES (%s, %s, %s, %s)',
            (username.lower(), hashed, name, 'user')
        )
        new_id = cursor.lastrowid
        cursor.close()
        conn.close()

        token = jwt.encode(
            {
                'id':       new_id,
                'username': username.lower(),
                'role':     'user',
                'name':     name,
                'exp':      datetime.now(tz=timezone.utc) + timedelta(hours=24)
            },
            JWT_SECRET,
            algorithm='HS256'
        )

        return jsonify({
            'message': 'Registration successful',
            'token':   token,
            'user':    {'id': new_id, 'username': username.lower(), 'role': 'user', 'name': name}
        })
    except Exception as e:
        print('Registration error:', e)
        return jsonify({'error': 'Server error during registration'}), 500


@app.route('/api/auth/me', methods=['GET'])
@authenticate_token
def me():
    return jsonify({'user': request.current_user})


# =============================================================================
#  WEATHER PROXY ENDPOINTS
# =============================================================================

@app.route('/api/weather/city', methods=['GET'])
def weather_city():
    q = request.args.get('q', '').strip()
    if not q:
        return jsonify({'error': 'City name (q) parameter is required'}), 400

    if not is_api_key_configured():
        print(f'Using DEMO weather fallback for city: {q}')
        return jsonify(generate_demo_weather(q))

    try:
        url  = f"https://api.openweathermap.org/data/2.5/weather?q={requests.utils.quote(q)}&units=metric&appid={os.getenv('WEATHER_API_KEY')}"
        return jsonify(fetch_json(url))
    except Exception as e:
        print(f'Error proxying weather for city "{q}":', e)
        return jsonify({'error': str(e)}), 500


@app.route('/api/weather/coords', methods=['GET'])
def weather_coords():
    lat = request.args.get('lat')
    lon = request.args.get('lon')
    if not lat or not lon:
        return jsonify({'error': 'Latitude (lat) and longitude (lon) are required'}), 400

    if not is_api_key_configured():
        print(f'Using DEMO weather fallback for coords: {lat}, {lon}')
        return jsonify(generate_demo_weather(f'Coords {lat}, {lon}'))

    try:
        url  = f"https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&units=metric&appid={os.getenv('WEATHER_API_KEY')}"
        return jsonify(fetch_json(url))
    except Exception as e:
        print(f'Error proxying weather for coords {lat}, {lon}:', e)
        return jsonify({'error': str(e)}), 500


@app.route('/api/weather/forecast', methods=['GET'])
def weather_forecast():
    lat = request.args.get('lat')
    lon = request.args.get('lon')
    if not lat or not lon:
        return jsonify({'error': 'Latitude (lat) and longitude (lon) are required'}), 400

    if not is_api_key_configured():
        return jsonify(generate_demo_forecast())

    try:
        url  = f"https://api.openweathermap.org/data/2.5/forecast?lat={lat}&lon={lon}&units=metric&appid={os.getenv('WEATHER_API_KEY')}"
        return jsonify(fetch_json(url))
    except Exception as e:
        print('Error proxying forecast:', e)
        return jsonify({'error': str(e)}), 500


@app.route('/api/weather/air_quality', methods=['GET'])
def air_quality():
    lat = request.args.get('lat')
    lon = request.args.get('lon')
    if not lat or not lon:
        return jsonify({'error': 'Latitude (lat) and longitude (lon) are required'}), 400

    if not is_api_key_configured():
        return jsonify({'list': [{'main': {'aqi': random.randint(1, 3)}}]})

    try:
        url  = f"https://api.openweathermap.org/data/2.5/air_pollution?lat={lat}&lon={lon}&appid={os.getenv('WEATHER_API_KEY')}"
        return jsonify(fetch_json(url))
    except Exception as e:
        print('Error proxying air quality:', e)
        return jsonify({'error': str(e)}), 500


# =============================================================================
#  DESTINATIONS CRUD ENDPOINTS
# =============================================================================

def _parse_dest(dest):
    """Parse activities JSON string in destination row."""
    activities = dest.get('activities', [])
    if isinstance(activities, str):
        try:
            activities = json.loads(activities)
        except Exception:
            activities = []
    dest['activities'] = activities
    return dest


@app.route('/api/destinations', methods=['GET'])
def get_destinations():
    try:
        conn   = get_pool().get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute('SELECT * FROM destinations')
        rows = cursor.fetchall()
        cursor.close()
        conn.close()
        destinations = [_parse_dest(dict(r)) for r in rows]
        return jsonify({'destinations': destinations})
    except Exception as e:
        print('Error fetching destinations:', e)
        return jsonify({'error': 'Failed to read destinations data'}), 500


@app.route('/api/destinations', methods=['POST'])
@require_admin
def create_destination():
    body = request.get_json() or {}

    if not body.get('name') or not body.get('location') or body.get('lat') is None or body.get('lng') is None:
        return jsonify({'error': 'Name, location, lat, and lng are required fields'}), 400

    activities = body.get('activities', [])
    if not isinstance(activities, list):
        activities = []

    try:
        conn   = get_pool().get_connection()
        cursor = conn.cursor()
        cursor.execute(
            """INSERT INTO destinations
               (name, location, lat, lng, description, image, rating, budget,
                budgetValue, distance, weatherTag, category, activities, openHours, bestTime)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
            (
                body['name'],
                body['location'],
                float(body['lat']),
                float(body['lng']),
                body.get('description', ''),
                body.get('image', 'assets/images/beach.png'),
                float(body.get('rating', 4.0)),
                body.get('budget', 'Free'),
                int(body.get('budgetValue', 0)),
                float(body.get('distance', 0)),
                body.get('weatherTag', 'sunny'),
                body.get('category', 'nature'),
                json.dumps(activities),
                body.get('openHours', '24 Hours'),
                body.get('bestTime', 'All Year')
            )
        )
        new_id = cursor.lastrowid
        cursor.close()
        conn.close()

        return jsonify({
            'message':     'Destination created successfully',
            'destination': {
                'id':          new_id,
                'name':        body['name'],
                'location':    body['location'],
                'lat':         float(body['lat']),
                'lng':         float(body['lng']),
                'description': body.get('description', ''),
                'image':       body.get('image', 'assets/images/beach.png'),
                'rating':      float(body.get('rating', 4.0)),
                'budget':      body.get('budget', 'Free'),
                'budgetValue': int(body.get('budgetValue', 0)),
                'distance':    float(body.get('distance', 0)),
                'weatherTag':  body.get('weatherTag', 'sunny'),
                'category':    body.get('category', 'nature'),
                'activities':  activities,
                'openHours':   body.get('openHours', '24 Hours'),
                'bestTime':    body.get('bestTime', 'All Year')
            }
        }), 201
    except Exception as e:
        print('Error creating destination:', e)
        return jsonify({'error': 'Failed to save destination'}), 500


@app.route('/api/destinations/<int:dest_id>', methods=['PUT'])
@require_admin
def update_destination(dest_id):
    body = request.get_json() or {}

    try:
        conn   = get_pool().get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute('SELECT * FROM destinations WHERE id = %s', (dest_id,))
        existing = cursor.fetchone()

        if not existing:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Destination not found'}), 404

        # Merge activities
        if 'activities' in body:
            activities = body['activities'] if isinstance(body['activities'], list) else []
        else:
            acts = existing.get('activities', [])
            if isinstance(acts, str):
                try:
                    activities = json.loads(acts)
                except Exception:
                    activities = []
            else:
                activities = acts if isinstance(acts, list) else []

        merged = {
            'name':        body.get('name',        existing['name']),
            'location':    body.get('location',    existing['location']),
            'lat':         float(body['lat'])        if 'lat'        in body else existing['lat'],
            'lng':         float(body['lng'])        if 'lng'        in body else existing['lng'],
            'description': body.get('description', existing['description']),
            'image':       body.get('image',       existing['image']),
            'rating':      float(body['rating'])    if 'rating'     in body else existing['rating'],
            'budget':      body.get('budget',      existing['budget']),
            'budgetValue': int(body['budgetValue']) if 'budgetValue' in body else existing['budgetValue'],
            'weatherTag':  body.get('weatherTag',  existing['weatherTag']),
            'category':    body.get('category',    existing['category']),
            'activities':  json.dumps(activities),
            'openHours':   body.get('openHours',   existing['openHours']),
            'bestTime':    body.get('bestTime',     existing['bestTime']),
        }

        cursor2 = conn.cursor()
        cursor2.execute(
            """UPDATE destinations SET
               name=%s, location=%s, lat=%s, lng=%s, description=%s, image=%s,
               rating=%s, budget=%s, budgetValue=%s, weatherTag=%s, category=%s,
               activities=%s, openHours=%s, bestTime=%s
               WHERE id=%s""",
            (
                merged['name'], merged['location'], merged['lat'], merged['lng'],
                merged['description'], merged['image'], merged['rating'],
                merged['budget'], merged['budgetValue'], merged['weatherTag'],
                merged['category'], merged['activities'], merged['openHours'],
                merged['bestTime'], dest_id
            )
        )
        cursor.close()
        cursor2.close()
        conn.close()

        return jsonify({
            'message':     'Destination updated successfully',
            'destination': {**merged, 'id': dest_id, 'activities': activities}
        })
    except Exception as e:
        print('Error updating destination:', e)
        return jsonify({'error': 'Failed to update destination'}), 500


@app.route('/api/destinations/<int:dest_id>', methods=['DELETE'])
@require_admin
def delete_destination(dest_id):
    try:
        conn   = get_pool().get_connection()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM destinations WHERE id = %s', (dest_id,))
        affected = cursor.rowcount
        cursor.close()
        conn.close()

        if affected == 0:
            return jsonify({'error': 'Destination not found'}), 404

        return jsonify({'message': 'Destination deleted successfully', 'id': dest_id})
    except Exception as e:
        print('Error deleting destination:', e)
        return jsonify({'error': 'Failed to delete destination'}), 500


# =============================================================================
#  REVIEWS ENDPOINTS
# =============================================================================

@app.route('/api/destinations/<int:dest_id>/reviews', methods=['GET'])
def get_reviews(dest_id):
    try:
        conn   = get_pool().get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """SELECT r.*, u.name as user_name
               FROM reviews r
               JOIN users u ON r.user_id = u.id
               WHERE r.destination_id = %s
               ORDER BY r.created_at DESC""",
            (dest_id,)
        )
        reviews = cursor.fetchall()
        cursor.close()
        conn.close()

        # Serialize datetime objects
        for r in reviews:
            if isinstance(r.get('created_at'), datetime):
                r['created_at'] = r['created_at'].isoformat()

        return jsonify({'reviews': reviews})
    except Exception as e:
        print('Error fetching reviews:', e)
        return jsonify({'error': 'Failed to fetch reviews'}), 500


@app.route('/api/destinations/<int:dest_id>/reviews', methods=['POST'])
@authenticate_token
def submit_review(dest_id):
    body             = request.get_json() or {}
    comfort_rating   = body.get('comfort_rating')
    weather_condition = body.get('weather_condition', '').strip()
    review_text      = body.get('review_text', '').strip()
    user_id          = request.current_user.get('id')

    if comfort_rating is None or not (1 <= int(comfort_rating) <= 5):
        return jsonify({'error': 'Comfort rating must be between 1 and 5'}), 400
    if not weather_condition or not review_text:
        return jsonify({'error': 'Weather condition and review text are required'}), 400

    try:
        conn   = get_pool().get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute('SELECT id FROM destinations WHERE id = %s', (dest_id,))
        if not cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({'error': 'Destination not found'}), 404

        cursor.execute(
            """INSERT INTO reviews (destination_id, user_id, comfort_rating, weather_condition, review_text)
               VALUES (%s, %s, %s, %s, %s)""",
            (dest_id, user_id, int(comfort_rating), weather_condition, review_text)
        )
        cursor.close()
        conn.close()

        return jsonify({'message': 'Review submitted successfully'}), 201
    except Exception as e:
        print('Error submitting review:', e)
        return jsonify({'error': 'Failed to submit review'}), 500


# =============================================================================
#  DEMO FALLBACK (matches original frontend logic)
# =============================================================================

def generate_demo_weather(city_name):
    conditions = [
        {'id': 800, 'main': 'Clear',  'description': 'clear sky',        'icon': '01d'},
        {'id': 801, 'main': 'Clouds', 'description': 'few clouds',       'icon': '02d'},
        {'id': 802, 'main': 'Clouds', 'description': 'scattered clouds', 'icon': '03d'},
        {'id': 500, 'main': 'Rain',   'description': 'light rain',       'icon': '10d'},
        {'id': 501, 'main': 'Rain',   'description': 'moderate rain',    'icon': '10d'},
    ]
    cond = random.choice(conditions)
    temp = round(25 + random.random() * 10)
    now  = int(time.time())

    return {
        'name': city_name,
        'sys':  {'country': 'ID', 'sunrise': now - 21600, 'sunset': now + 21600},
        'coord': {'lat': -6.2088, 'lon': 106.8456},
        'main': {
            'temp':       temp,
            'feels_like': temp + 2,
            'humidity':   round(60 + random.random() * 30),
            'pressure':   1013
        },
        'weather':    [cond],
        'wind':       {'speed': round(random.random() * 10, 1), 'deg': round(random.random() * 360)},
        'clouds':     {'all': round(random.random() * 100)},
        'visibility': 10000,
        'dt':         now
    }


def generate_demo_forecast():
    icons = ['01d', '02d', '03d', '04d', '09d', '10d']
    descs = ['clear sky', 'few clouds', 'scattered clouds', 'overcast clouds', 'shower rain', 'light rain']
    now   = int(time.time())
    forecasts = []

    for i in range(40):
        idx      = random.randint(0, len(icons) - 1)
        temp_base = 26 + random.random() * 8
        dt       = now + i * 10800
        dt_str   = datetime.fromtimestamp(dt).strftime('%Y-%m-%d %H:%M:%S')
        main_str = 'Clear' if idx < 2 else ('Clouds' if idx < 4 else 'Rain')
        forecasts.append({
            'dt':   dt,
            'main': {
                'temp':     round(temp_base, 1),
                'temp_min': round(temp_base - 2, 1),
                'temp_max': round(temp_base + 2, 1),
                'humidity': round(60 + random.random() * 30)
            },
            'weather': [{'id': 800 + idx, 'main': main_str, 'description': descs[idx], 'icon': icons[idx]}],
            'wind':    {'speed': round(random.random() * 10, 1)},
            'pop':     round(random.random(), 2),
            'dt_txt':  dt_str
        })

    return {'list': forecasts}


# =============================================================================
#  ENTRY POINT
# =============================================================================

if __name__ == '__main__':
    try:
        init_database()
        print('=' * 50)
        print(f'[OK] WeatherGo server running at http://localhost:{PORT}')
        print(f'[INFO] Serving static assets from workspace directory')
        print(f'[INFO] Key configured: {"Yes (Real Weather)" if is_api_key_configured() else "No (Simulated/Demo Mode)"}')
        print('=' * 50)
        app.run(host='0.0.0.0', port=PORT, debug=False)
    except Exception as e:
        print(f'[ERROR] Failed to start server: {e}')
        exit(1)
