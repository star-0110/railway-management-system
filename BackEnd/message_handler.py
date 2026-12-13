import json
import logging
import os


LOG_FILE = "logs/railway-logs.txt"

SYSTEM_ID = "miniature-loop-01"
MAX_ULTRASONIC_DISTANCE = 200

os.makedirs(os.path.dirname(LOG_FILE), exist_ok=True)


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
    handlers=[
        logging.FileHandler(LOG_FILE, encoding="utf-8"),
        logging.StreamHandler()
    ],
    force=True
)


def validate_message(topic, data):

    if not isinstance(data, dict):
        return False, "Message must be a JSON object"

    # Common field validation
    if not isinstance(data.get("system_id"), str):
        return False, "Invalid or missing system_id"

    if data["system_id"] != SYSTEM_ID:
        return False, "Unknown system_id"

    # Sensors validation
    if topic == "railway/sensors":

        required_fields = [
            "ultrasonic_distance_cm",
            "ir1",
            "ir2",
            "ir3"
        ]

        for field in required_fields:
            if field not in data:
                return False, f"Missing field: {field}"

        distance = data["ultrasonic_distance_cm"]

        if (
            type(distance) not in (int, float)
            or not 0 <= distance <= MAX_ULTRASONIC_DISTANCE
        ):
            return False, "Invalid ultrasonic distance"

        for sensor in ["ir1", "ir2", "ir3"]:

            if type(data[sensor]) is not int or data[sensor] not in (0, 1):
                return False, f"Invalid value for {sensor}"

    # Events validation
    elif topic == "railway/events":

        allowed_events = [
            "TRAIN_DETECTED",
            "TRAIN_ARRIVED",
            "TRAIN_LEFT"
        ]

        if data.get("event") not in allowed_events:
            return False, "Invalid or missing event"

    # Status validation
    elif topic == "railway/status":

        if data.get("gate") not in ["OPEN", "CLOSED"]:
            return False, "Invalid gate status"

        if data.get("signal") not in ["RED", "YELLOW", "GREEN"]:
            return False, "Invalid signal status"

        if type(data.get("buzzer")) is not bool:
            return False, "Invalid buzzer status"

    # Sensor health validation
    elif topic == "railway/health":

        if type(data.get("online")) is not bool:
            return False, "Invalid online status"

        if data["online"] is False:
            return True, "Valid offline message"

        for sensor in ["ultrasonic", "ir1", "ir2", "ir3"]:
            health = data.get(sensor)
            if not isinstance(health, dict):
                return False, f"Missing health field: {sensor}"
            if health.get("level") not in ["OK", "SUSPECT", "FAULT"]:
                return False, f"Invalid health level for {sensor}"
            if health.get("reason") not in [
                "NONE",
                "NO_ECHO",
                "MISSED_TRAIN",
                "WIRE_DISCONNECTED",
                "STUCK_DETECTING"
            ]:
                return False, f"Invalid health reason for {sensor}"

    else:
        return False, f"Unknown topic: {topic}"

    return True, "Valid message"


def handle_message(topic, payload):

    try:
        message = payload.decode("utf-8")
        data = json.loads(message)

        is_valid, error = validate_message(topic, data)

        if not is_valid:
            logging.warning(f"Rejected message: {error}")
            return

        logging.info(
            f"Message received | Topic: {topic} | Data: {data}"
        )
        return data

    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        logging.error(f"Invalid message format: {error}")

    except OSError as error:
        logging.error(f"File logging error: {error}")