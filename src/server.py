from flask import Flask, request, jsonify
from flask_cors import CORS
from flask import send_from_directory

from datetime import datetime, timezone
import sqlite3
import uuid

import os

from PIL import Image, UnidentifiedImageError
from PIL.ExifTags import TAGS, GPSTAGS

app = Flask(__name__)
CORS(app)

app.config['MAX_CONTENT_LENGTH'] = 10 * 1024 * 1024

@app.route('/report', methods=['POST'])
def report():
    license_plate = request.form.get("license")
    description = request.form.get("description")
    image = request.files.get("image")

    if not license_plate or not image or not image.filename:
        return jsonify({"error": "Missing required fields"}), 400

    try:
        # Verify that the file is a valid image
        img = Image.open(image)
        img.verify()

        # Reopen it because verify() consumes the image data
        image.stream.seek(0)
        img = Image.open(image)

        # Only allow JPEG and PNG
        if img.format not in ("JPEG", "PNG"):
            return jsonify({"error": "Only JPEG and PNG images are supported"}), 400

        # Generate filename using the actual image format
        extension = ".jpg" if img.format == "JPEG" else ".png"
        filename = f"{uuid.uuid4()}{extension}"

        data_folder = os.path.abspath(os.path.join(app.root_path, '..', 'data'))
        img.save(os.path.join(data_folder, filename))

    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        return jsonify({"error": "Invalid or unsupported image"}), 400

    incident_timestamp = getImageTimestamp(image)

    latitude = request.form.get("latitude")
    longitude = request.form.get("longitude")

    vehicle_type = request.form.get("vehicle_type")

    if latitude is None or longitude is None:
        return jsonify({
            "error": "Form data does not include complete GPS location"
        }), 400

    report_timestamp = datetime.now(timezone.utc).isoformat()

    addReport(
        license_plate, 
        incident_timestamp, 
        report_timestamp, 
        latitude, 
        longitude, 
        description, 
        filename, 
        vehicle_type)
    
    getLatestReports()

    return jsonify({"message": "Successfully completed report."}), 200

@app.route('/locations', methods=['GET'])
def get_locations():
    data = getLatestReports(100)

    formatted_reports = [
        {
            "id": row[0],
            "license": row[1],
            "incident_timestamp": row[2],
            "report_timestamp": row[3],
            "latitude": row[4],
            "longitude": row[5],
            "description": row[6],
            "image": row[7],
            "vehicle_type": row[8]
        }
        for row in data
    ]

    return jsonify({"reports": formatted_reports})


@app.route('/images/<filename>')
def get_image(filename):
    return send_from_directory('../data', filename)

@app.route('/statistics')
def statistics():
    connection = sqlite3.connect("data/statistics.db")
    cursor = connection.cursor()
    cursor.execute("SELECT * FROM type_counts")
    rows = cursor.fetchall()
    connection.close()
    return rows


def connectDatabase():
    connection = sqlite3.connect("data/database.db")
    print("Database created or opened successfully.")

    cursor = connection.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            license TEXT,
            incident_timestamp INTEGER,
            report_timestamp INTEGER,
            latitude REAL,
            longitude REAL,
            description TEXT,
            image TEXT,
            vehicle_type TEXT
        )
    """)

    connection.close()
    data_folder = os.path.abspath(os.path.join(app.root_path, '..', 'data'))
    os.makedirs(data_folder, exist_ok=True)


def connectStatistics():
    connection = sqlite3.connect("data/statistics.db")
    print("Statistics db created or opened successfully.")

    cursor = connection.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS type_counts (
            item_type TEXT PRIMARY KEY,
            count INTEGER NOT NULL DEFAULT 0
        );
    """)

    connection.close()


def countType(item_type):
    connection = sqlite3.connect("data/statistics.db")
    cursor = connection.cursor()

    cursor.execute(
        """
            INSERT INTO type_counts (item_type, count)
            VALUES (?, 1)
            ON CONFLICT(item_type) DO UPDATE SET count = count + 1
        """, (item_type,),
    )

    connection.commit()
    connection.close()


def getLatestReports(max=10):
    connection = sqlite3.connect("data/database.db")
    cursor = connection.cursor()

    cursor.execute("SELECT * FROM reports ORDER BY id DESC")
    rows = cursor.fetchmany(max)
    connection.close()

    return rows


def addReport(license, incident_timestamp, report_timestamp, latitude, longitude, description, image, vehicle_type):
    connection = sqlite3.connect("data/database.db")
    cursor = connection.cursor()

    cursor.execute(
        """
        INSERT INTO reports (license, incident_timestamp, report_timestamp, latitude, longitude, description, image, vehicle_type)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (license, incident_timestamp, report_timestamp, latitude, longitude, description, image, vehicle_type),
    )

    connection.commit()
    connection.close()

    countType(vehicle_type)


# Will be needed later
def get_gps_coordinates(image):
    try:
        img = Image.open(image)
        exif = img.getexif()

        print("EXIF tags:", {TAGS.get(k, k): v for k, v in exif.items()})

        gps_info = exif.get_ifd(0x8825)
        print("GPS info:", gps_info)

        if not gps_info:
            print("No GPS metadata found")
            return None, None

        gps = {
            GPSTAGS.get(key, key): value
            for key, value in gps_info.items()
        }

        print("Decoded GPS:", gps)

        def convert_to_degrees(value):
            degrees, minutes, seconds = value
            return float(degrees) + float(minutes) / 60 + float(seconds) / 3600

        latitude = convert_to_degrees(gps["GPSLatitude"])
        longitude = convert_to_degrees(gps["GPSLongitude"])

        if gps["GPSLatitudeRef"] == "S":
            latitude = -latitude

        if gps["GPSLongitudeRef"] == "W":
            longitude = -longitude

        return latitude, longitude

    except Exception as e:
        print("GPS extraction error:", repr(e))
        return None, None

# Gets the timestamp from image metadata to use as incident timestamp
def getImageTimestamp(image):
    img = Image.open(image)
    exif = img.getexif()

    exif_ifd = exif.get_ifd(0x8769)\

    timestamp_str = (
        exif_ifd.get(36867)      # DateTimeOriginal (when photo was taken)
        or exif_ifd.get(36868)   # DateTimeDigitized
        or exif.get(306)         # DateTime (top-level IFD0, often file modification time)
    )

    if not timestamp_str:
        return None

    try:
        timestamp = int(datetime.strptime(
            timestamp_str, "%Y:%m:%d %H:%M:%S"
        ).timestamp() * 1000)
    except ValueError:
        return None

    return timestamp


# Setup
connectDatabase()
connectStatistics()


if __name__ == "__main__":
    app.run(debug=True)