import express from "express";
import fetch from "node-fetch";
import haversine from "haversine";
import * as fs from 'node:fs';
import csv from "csv-parser";

const app = express();
const PORT = process.env.PORT || 3000;

const FLIGHT_URL = "https://gist.githubusercontent.com/bgdavidx/132a9e3b9c70897bc07cfa5ca25747be/raw/8dbbe1db38087fad4a8c8ade48e741d6fad8c872/gistfile1.txt";

const AIRPORTS_FILE = "./airports.dat";
const airportCoords = new Map();

fs.createReadStream(AIRPORTS_FILE)
    .pipe(csv({ headers: false }))
    .on("data", (row) => {
        const iata = row[4];
        const lat = parseFloat(row[6]);
        const lon = parseFloat(row[7]);
        if (iata && !isNaN(lat) && !isNaN(lon)) {
            airportCoords.set(iata, { latitude: lat, longitude: lon });
        }
    })
    .on("end", () => {
        console.log("loaded successfully airports");
    });

// === bonus function here ===
async function getDistanceBetweenAirports() {}

async function getDistanceBetweenAirports(code1, code2) {
    return 1;
}

function getDurationHours(departureTime, arrivalTime) {
    return (new Date(arrivalTime) - new Date(departureTime)) / (1000 * 60 * 60);
}

async function getFlightScore(flight, preferredCarrier) {
    const durationHours = getDurationHours(flight.departureTime, flight.arrivalTime);
    const carrierPreference = flight.carrier === preferredCarrier ? 0.9 : 1.0;
    const distance = await getDistanceBetweenAirports(flight.origin, flight.destination);
    return (durationHours * carrierPreference) + distance;
}

app.get("/flights", async (req, res) => {
    const { preferredCarrier, maxDuration, minDate, maxDate } = req.query;

    try {
        const response = await fetch(FLIGHT_URL);

        const flights = await response.json();

        const results = [];
        for (const flight of flights) {
            const departureDate = new Date(flight.departureTime);
            const durationHours  = getDurationHours(flight.departureTime, flight.arrivalTime);

            if (minDate && departureDate < new Date(minDate)) continue;
            if (maxDate && departureDate > new Date(maxDate)) continue;

            if (maxDuration && durationHours > parseFloat(maxDuration)) continue;

            const score = await getFlightScore(flight, preferredCarrier);
            results.push({ ...flight, durationHours, score });
        }

        results.sort((a, b) => a.score - b.score);

        res.json(results);
    } catch (err) {
        console.error("Error fetching or processing flights: ", err);
        res.status(500).json({ error: "Failed to fetch or process flight data"});
    }
});

app.listen(PORT, () => {
    console.log("Flight Search API running...");
});
