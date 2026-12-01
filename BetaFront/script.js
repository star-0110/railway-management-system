/*
now we made this things
-> live simulated sensor reading
-> automatic dashboar update
-> dynamic system alerts
-> last update timestamp
*/

const railwayData = {
    railwayStatus: "Normal",
    espStatus: "Disconnected",
    wifiStatus: "Connected",

    trainSpeed: 80,
    distance: 150,
    signal: "Green",
    gate: "Open",

    ultrasonic: "Working",
    ir: "Working",
    servo: "Working"
};


document.getElementById("train-speed").textContent =
    railwayData.trainSpeed + " km/h";

document.getElementById("distance").textContent =
    railwayData.distance + " cm";

document.getElementById("gate").textContent =
    railwayData.gate;


function updateStatus(elementId, status) {
    const element = document.getElementById(elementId);

    element.textContent = status;
    element.className = "";

    if (
        status === "Normal" ||
        status === "Connected" ||
        status === "Working" ||
        status === "Green"
    ) {
        element.classList.add("status-normal");
    }
    else if (status === "Warning") {
        element.classList.add("status-warning");
    }
    else if (
        status === "Danger" ||
        status === "Disconnected" ||
        status === "Failed" ||
        status === "Red"
    ) {
        element.classList.add("status-danger");
    }
    else {
        element.classList.add("status-unknown");
    }
}



updateStatus("railway-status", railwayData.railwayStatus);
updateStatus("esp-status", railwayData.espStatus);
updateStatus("wifi-status", railwayData.wifiStatus);
updateStatus("signal", railwayData.signal);
updateStatus("ultrasonic-status", railwayData.ultrasonic);
updateStatus("ir-status", railwayData.ir);
updateStatus("servo-status", railwayData.servo);



function showAlert(message, type) {
    const container = document.getElementById("alert-container");

    const alert = document.createElement("div");

    alert.classList.add("alert", `alert-${type}`);
    alert.textContent = message;

    container.appendChild(alert);
}
// let previousSensorStatus = railwayData.ultrasonic;
// let previousEspStatus = railwayData.espStatus;
// thats an essential function
// we should make a few changes to this function
function checkSystemAlerts(){
    const container = document.getElementById("alert-container");
    container.innerHTML = "";
    if(railwayData.espStatus === "Disconnected"){
        showAlert("ESP32 is disconnected!","danger");
    }
    if(railwayData.ultrasonic === "Failed"){
        showAlert("Ultrasonic sensor failure!","danger");
    }
    /* 
    at our code we show if distance about ultrasonic and the train
    less than 25 so , we should check about this condition later.
    */
    if(railwayData.distance<50){
        showAlert("Obstacle detected!","warning");
    }
    if(
        railwayData.espStatus === "Connected" &&
        railwayData.distance >= 50
    ){
        showAlert("System is running normally.","info");
    }
    // previousSensorStatus = railwayData.ultrasonic;
    // previousEspStatus = railwayData.espStatus;
}

function updateDashboard(){
    document.getElementById("train-speed").textContent = railwayData.trainSpeed + " km/h";
    document.getElementById("distance").textContent = railwayData.distance + " cm";
    document.getElementById("gate").textContent = railwayData.gate;

    updateStatus("railway-status", railwayData.railwayStatus);
    updateStatus("esp-status", railwayData.espStatus);
    updateStatus("wifi-status", railwayData.wifiStatus);
    updateStatus("signal", railwayData.signal);
    updateStatus("ultrasonic-status", railwayData.ultrasonic);
    updateStatus("ir-status", railwayData.ir);
    updateStatus("servo-status", railwayData.servo);
    checkSystemAlerts();
    document.getElementById("last-update").textContent =
    new Date().toLocaleTimeString();
}
// it will be deleted after testing the code
function simulateSensor() {

    const sensorFailed = Math.random() < 0.2;

    if (sensorFailed) {
        railwayData.ultrasonic = "Failed";
        railwayData.distance = 0;
    }
    else {
        railwayData.ultrasonic = "Working";
        railwayData.distance =
            Math.floor(Math.random() * 191) + 10;
    }

    updateDashboard();
}

setInterval(simulateSensor, 2000);
updateDashboard();

