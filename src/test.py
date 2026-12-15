import requests
import time

def addParkingReport():
    timestamp = int(time.time() * 1000)
    license = "BFLF " + str(599)
    latitude = 45.42635
    longitude = -75.67777

    payload = {"license": license, "timestamp": timestamp, "latitude": latitude, "longitude": longitude}
    response = requests.post("http://localhost:5000/report", json=payload)

    return response


print(addParkingReport())