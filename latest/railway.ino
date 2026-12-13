#include <LiquidCrystal_I2C.h>
#include <ESP32Servo.h>
#include <Wire.h>

// MQTT and Wi-Fi libraries
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);

Servo myservo1;
Servo myservo2;
int servo1 = 12;
int servo2 = 13;

int trig = 5;
int echo = 18;
int d;
long duration;

int IR1 = 4, IR2 = 19, IR3 = 23;
int ir1, ir2, ir3;
int buz = 33;
int ledR = 32, ledG = 2, ledY = 25;

int arrivalFlag = 0; // indicates whether a train has arrived on the first station or not
int trainFlag = 0; // indicates whether the ultrasonic has detected the train or not

bool buzActive = false;
bool buzToneOn = false;
unsigned long lastBuzMillis = 0;
unsigned long lastLcdMillis = 0;
unsigned long lastUSMillis = 0;

const unsigned long buzOnTime = 350;   // 350 ms ON
const unsigned long buzOffTime = 100;  // 100 ms OFF
const unsigned long lcdInterval = 150; // Update distance every 150 ms
const unsigned long USInterval = 1000; // Update distance every 150 ms

const int freq = 720;
const int resolution = 8;


// =====================================================
// Wi-Fi Configuration
// =====================================================

// Replace these values with your Wi-Fi network credentials.
const char* ssid = "YOUR_WIFI_SSID";
const char* wifiPassword = "YOUR_WIFI_PASSWORD";

// Stores the time of the last Wi-Fi connection attempt.
unsigned long lastWiFiAttempt = 0;

// Defines the minimum interval between Wi-Fi reconnection attempts.
const unsigned long wifiRetryInterval = 10000;


// =====================================================
// MQTT Broker Configuration
// =====================================================

// EMQX Cloud broker information.
const char* mqttServer = "m181d032.aka.eu-central-1.emqxsl.com";
const int mqttPort = 8883;

// MQTT authentication credentials.
const char* mqttUsername = "elskart7";
const char* mqttPassword = "YOUR_MQTT_PASSWORD";

// Unique identifier for this railway monitoring system.
const char* systemId = "miniature-loop-01";

// MQTT topics used to organize the published messages.
const char* sensorsTopic = "railway/sensors";
const char* eventsTopic = "railway/events";
const char* statusTopic = "railway/status";

// Stores the time of the last MQTT connection attempt.
unsigned long lastMqttAttempt = 0;

// Defines the minimum interval between MQTT reconnection attempts.
const unsigned long mqttRetryInterval = 5000;


// =====================================================
// TLS Certificate Configuration
// =====================================================

// Paste the complete contents of your EMQX .crt certificate here.
// Keep both BEGIN CERTIFICATE and END CERTIFICATE lines.
const char* rootCACertificate = R"EOF(
-----BEGIN CERTIFICATE-----
MIIDjjCCAnagAwIBAgIQAzrx5qcRqaC7KGSxHQn65TANBgkqhkiG9w0BAQsFADBh
MQswCQYDVQQGEwJVUzEVMBMGA1UEChMMRGlnaUNlcnQgSW5jMRkwFwYDVQQLExB3
d3cuZGlnaWNlcnQuY29tMSAwHgYDVQQDExdEaWdpQ2VydCBHbG9iYWwgUm9vdCBH
MjAeFw0xMzA4MDExMjAwMDBaFw0zODAxMTUxMjAwMDBaMGExCzAJBgNVBAYTAlVT
MRUwEwYDVQQKEwxEaWdpQ2VydCBJbmMxGTAXBgNVBAsTEHd3dy5kaWdpY2VydC5j
b20xIDAeBgNVBAMTF0RpZ2lDZXJ0IEdsb2JhbCBSb290IEcyMIIBIjANBgkqhkiG
9w0BAQEFAAOCAQ8AMIIBCgKCAQEAuzfNNNx7a8myaJCtSnX/RrohCgiN9RlUyfuI
2/Ou8jqJkTx65qsGGmvPrC3oXgkkRLpimn7Wo6h+4FR1IAWsULecYxpsMNzaHxmx
1x7e/dfgy5SDN67sH0NO3Xss0r0upS/kqbitOtSZpLYl6ZtrAGCSYP9PIUkY92eQ
q2EGnI/yuum06ZIya7XzV+hdG82MHauVBJVJ8zUtluNJbd134/tJS7SsVQepj5Wz
tCO7TG1F8PapspUwtP1MVYwnSlcUfIKdzXOS0xZKBgyMUNGPHgm+F6HmIcr9g+UQ
vIOlCsRnKPZzFBQ9RnbDhxSJITRNrw9FDKZJobq7nMWxM4MphQIDAQABo0IwQDAP
BgNVHRMBAf8EBTADAQH/MA4GA1UdDwEB/wQEAwIBhjAdBgNVHQ4EFgQUTiJUIBiV
5uNu5g/6+rkS7QYXjzkwDQYJKoZIhvcNAQELBQADggEBAGBnKJRvDkhj6zHd6mcY
1Yl9PMWLSn/pvtsrF9+wX3N3KjITOYFnQoQj8kVnNeyIv/iPsGEMNKSuIEyExtv4
NeF22d+mQrvHRAiGfzZ0JFrabA0UWTW98kndth/Jsw1HKj2ZL7tcu7XUIOGZX1NG
Fdtom/DzMNU+MeKNhJ7jitralj41E6Vf8PlwUHBHQRFXGU7Aj64GxJUTFy8bJZ91
8rGOmaFvE7FBcf6IKshPECBV1/MUReXgRPTqh5Uykw7+U0b6LJ3/iyK5S9kJRaTe
pLiaWN0bfVKfjllDiIGknibVb63dDcY3fe0Dkhvld1927jyNxF1WW6LZZm6zNTfl
MrY=
-----END CERTIFICATE-----
)EOF";


// =====================================================
// MQTT Client Objects
// =====================================================

// Creates a secure network client that supports TLS encryption.
WiFiClientSecure espClient;

// Creates the MQTT client using the secure network connection.
PubSubClient mqttClient(espClient);


// =====================================================
// MQTT Publishing Timers and System States
// =====================================================

// Controls how frequently sensor readings are published.
unsigned long lastSensorPublish = 0;
const unsigned long sensorPublishInterval = 1000;

// Tracks the previous ultrasonic detection state.
// This prevents publishing TRAIN_DETECTED repeatedly.
bool previousUltrasonicDetection = false;

// Stores the last successfully published system status.
// These variables prevent duplicate status messages.
String lastPublishedGate = "";
String lastPublishedSignal = "";
bool lastPublishedBuzzer = false;


// =====================================================
// Wi-Fi Connection Function
// =====================================================

void connectWiFi() {

  // Start connecting only when Wi-Fi is disconnected.
  if (WiFi.status() != WL_CONNECTED) {

    unsigned long now = millis();

    // Avoid repeatedly attempting Wi-Fi connection.
    if (now - lastWiFiAttempt >= wifiRetryInterval) {

      lastWiFiAttempt = now;

      Serial.println("Connecting to WiFi...");

      WiFi.begin(ssid, wifiPassword);
    }
  }
}


// =====================================================
// MQTT Connection Function
// =====================================================

void connectMQTT() {

  // MQTT connection is possible only after Wi-Fi connects.
  if (WiFi.status() != WL_CONNECTED) {
    return;
  }

  // No need to reconnect if MQTT is already connected.
  if (mqttClient.connected()) {
    return;
  }

  unsigned long now = millis();

  // Limit MQTT reconnection attempts.
  if (now - lastMqttAttempt >= mqttRetryInterval) {

    lastMqttAttempt = now;

    Serial.print("Connecting to MQTT...");

    // Generate a client ID for the ESP32.
    String clientId = "ESP32-Railway-" + String(random(0xffff), HEX);

    // Connect to the broker using username and password.
    if (mqttClient.connect(
          clientId.c_str(),
          mqttUsername,
          mqttPassword
        )) {

      Serial.println("Connected to EMQX!");

    } else {

      Serial.print("Connection failed. State: ");
      Serial.println(mqttClient.state());
    }
  }
}


// =====================================================
// Publish Sensor Data
// Topic: railway/sensors
// =====================================================

void publishSensorData() {

  // Do not publish if MQTT is disconnected.
  if (!mqttClient.connected()) {
    return;
  }

  // Create a JSON message containing the current sensor readings.
  char payload[256];

  snprintf(payload, sizeof(payload),
    "{\"system_id\":\"%s\","
    "\"ultrasonic_distance_cm\":%d,"
    "\"ir1\":%d,"
    "\"ir2\":%d,"
    "\"ir3\":%d}",
    systemId,
    d,
    ir1,
    ir2,
    ir3
  );

  // Publish the sensor readings to the sensors topic.
  if (mqttClient.publish(sensorsTopic, payload)) {

    Serial.println("Sensor data published:");
    Serial.println(payload);

  } else {

    Serial.println("Sensor publishing failed!");
  }
}


// =====================================================
// Publish System Events
// Topic: railway/events
// =====================================================

void publishEvent(const char* eventName) {

  // Do not publish if MQTT is disconnected.
  if (!mqttClient.connected()) {
    return;
  }

  // Create a JSON message describing the detected event.
  char payload[128];

  snprintf(payload, sizeof(payload),
    "{\"system_id\":\"%s\","
    "\"event\":\"%s\"}",
    systemId,
    eventName
  );

  // Publish the event to the events topic.
  if (mqttClient.publish(eventsTopic, payload)) {

    Serial.println("Event published:");
    Serial.println(payload);

  } else {

    Serial.println("Event publishing failed!");
  }
}


// =====================================================
// Publish System Status
// Topic: railway/status
// =====================================================

void publishStatus(
  const char* gate,
  const char* signal,
  bool buzzer
) {

  // Do not publish if MQTT is disconnected.
  if (!mqttClient.connected()) {
    return;
  }

  // Check whether the system status has actually changed.
  // This prevents sending duplicate status messages.
  if (lastPublishedGate == gate &&
      lastPublishedSignal == signal &&
      lastPublishedBuzzer == buzzer) {

    return;
  }

  // Create a JSON message containing the current system status.
  char payload[192];

  snprintf(payload, sizeof(payload),
    "{\"system_id\":\"%s\","
    "\"gate\":\"%s\","
    "\"signal\":\"%s\","
    "\"buzzer\":%s}",
    systemId,
    gate,
    signal,
    buzzer ? "true" : "false"
  );

  // Publish the new status to the status topic.
  if (mqttClient.publish(statusTopic, payload)) {

    Serial.println("System status published:");
    Serial.println(payload);

    // Update the stored status only after successful publishing.
    lastPublishedGate = gate;
    lastPublishedSignal = signal;
    lastPublishedBuzzer = buzzer;

  } else {

    Serial.println("Status publishing failed!");
  }
}


// =====================================================
// Original Hardware Functions
// =====================================================

void buzOn() {
  ledcWriteTone(buz, freq);  // 720 Hz ON
  buzToneOn = true;
}

void buzOff() {
  ledcWriteTone(buz, 0);     // OFF
  buzToneOn = false;
}

void printStatus(const char* msg, int col) {
  lcd.setCursor(0, 0);
  lcd.print("                "); // Clear line 0 smoothly without lcd.clear()
  lcd.setCursor(col, 0);
  lcd.print(msg);
}

void setup() {
  ESP32PWM::allocateTimer(0);
  ESP32PWM::allocateTimer(1);
  ESP32PWM::allocateTimer(2);
  ESP32PWM::allocateTimer(3);

  myservo1.setPeriodHertz(50);
  myservo2.setPeriodHertz(50);
  myservo1.attach(servo1, 1000, 2000);
  myservo2.attach(servo2, 1000, 2000);

  pinMode(IR1, INPUT);
  pinMode(IR2, INPUT);
  pinMode(IR3, INPUT);

  pinMode(trig, OUTPUT);
  pinMode(echo, INPUT);

  pinMode(ledR, OUTPUT);
  pinMode(ledG, OUTPUT);
  pinMode(ledY, OUTPUT);

  ledcAttach(buz, freq, resolution);
  buzOff();

  lcd.init();
  lcd.backlight();
  Serial.begin(9600);
  printStatus("Welcome", 1);

  // Configure the TLS certificate used to verify the MQTT broker.
  espClient.setCACert(rootCACertificate);

  // Configure the MQTT broker address and port.
  mqttClient.setServer(mqttServer, mqttPort);

  // Set a connection timeout for MQTT operations.
  mqttClient.setSocketTimeout(2);

  // Start the Wi-Fi connection without waiting for it to complete.
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, wifiPassword);

  Serial.println("Starting Railway Monitoring System...");
}

void loop() {
  unsigned long now = millis();

  // Maintain Wi-Fi and MQTT connections.
  // These functions do not use delay() to wait for reconnection.
  connectWiFi();
  connectMQTT();

  // Process incoming and outgoing MQTT network traffic.
  if (mqttClient.connected()) {
    mqttClient.loop();
  }

  ir1 = digitalRead(IR1);
  ir2 = digitalRead(IR2);
  ir3 = digitalRead(IR3);

  // Update distance every 150 ms without delay() or lcd.clear()
  if (now - lastLcdMillis >= lcdInterval) {
    lastLcdMillis = now;

    digitalWrite(trig, LOW);
    delayMicroseconds(2);
    digitalWrite(trig, HIGH);
    delayMicroseconds(10);
    digitalWrite(trig, LOW);

    duration = pulseIn(echo, HIGH, 25000);
    d = duration * 0.034 / 2;

    lcd.setCursor(2, 1);
    lcd.print("Distance=");
    lcd.print(d);
    lcd.print("   "); // Overwrites old digits like 120 -> 15 cleanly
  }

  if (duration > 0 && d > 0 && d < 25) {
    trainFlag = 1;
  }

  // Detect the beginning of an ultrasonic detection.
  // The event is published only once for each detection transition.
  bool ultrasonicDetected = (duration > 0 && d > 0 && d < 25);

  if (ultrasonicDetected && !previousUltrasonicDetection) {
    publishEvent("TRAIN_DETECTED");
  }

  previousUltrasonicDetection = ultrasonicDetected;

  // Publish sensor readings periodically.
  if (now - lastSensorPublish >= sensorPublishInterval) {

    lastSensorPublish = now;

    publishSensorData();
  }

  // train arriving at first sensor (red light)
  if (ir1 == 0 && ir2 == 1 && ir3 == 1 &&
    arrivalFlag == 0 && trainFlag == 1) {

    trainFlag = 0;

    myservo1.write(0);
    myservo2.write(0);

    printStatus("Train arrived", 1);

    digitalWrite(ledR, HIGH);
    digitalWrite(ledG, LOW);
    digitalWrite(ledY, LOW);

    buzActive = true;
    lastBuzMillis = now;
    buzOn();

    arrivalFlag = 1;

    // Publish the train arrival event.
    publishEvent("TRAIN_ARRIVED");

    // Publish the updated gate, signal, and buzzer status.
    publishStatus("CLOSED", "RED", true);
  }

// train arriving at second sensor (yellow light)
  else if (ir1 == 1 && ir2 == 0 && ir3 == 1 &&
         arrivalFlag == 1) {

    digitalWrite(ledR, LOW);
    digitalWrite(ledY, HIGH);
    digitalWrite(ledG, LOW);

    printStatus("Get Ready!", 3);

    // Publish the updated signal status.
    // Duplicate messages are prevented by publishStatus().
    publishStatus("CLOSED", "YELLOW", buzActive);
  }

  // train arriving at third sensor (green light)
  else if (ir1 == 1 && ir2 == 1 && ir3 == 0 &&
         arrivalFlag == 1) {

    digitalWrite(ledR, LOW);
    digitalWrite(ledY, LOW);
    digitalWrite(ledG, HIGH);

    printStatus("Train Left", 3);

    myservo1.write(180);
    myservo2.write(180);

    buzActive = false;
    buzOff();

    arrivalFlag = 0;
    trainFlag = 0;

    // Publish the train departure event.
    publishEvent("TRAIN_LEFT");

    // Publish the updated gate, signal, and buzzer status.
    publishStatus("OPEN", "GREEN", false);
  }

  // Toggle 720 Hz ON (350 ms) and OFF (100 ms) without delay()
  if (buzActive) {

    unsigned long interval = buzToneOn ? buzOnTime : buzOffTime;
    if (now - lastBuzMillis >= interval) {
      lastBuzMillis = now;

      if (buzToneOn) {
        buzOff();
      }

       else {
        buzOn();
      }
    }
  }
}
