import { Platform } from "react-native";
import { NearbyHospital } from "../types/donor";

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function getCurrentCoordinates(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        (err) => {
          reject(new Error(err.message || "Location permission denied."));
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    } else {
      reject(new Error("Geolocation is not supported on this device/browser."));
    }
  });
}

export async function geocodeCity(
  cityQuery: string
): Promise<{ latitude: number; longitude: number; displayName: string }> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
    cityQuery
  )}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error("Unable to look up city coordinates.");
  }
  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error(`No location found for "${cityQuery}".`);
  }
  return {
    latitude: parseFloat(data[0].lat),
    longitude: parseFloat(data[0].lon),
    displayName: data[0].display_name,
  };
}

export async function fetchNearestHospitals(
  latitude: number,
  longitude: number,
  radiusMeters = 10000
): Promise<NearbyHospital[]> {
  const query = `
    [out:json][timeout:15];
    (
      node["amenity"="hospital"](around:${radiusMeters},${latitude},${longitude});
      way["amenity"="hospital"](around:${radiusMeters},${latitude},${longitude});
      node["healthcare"="blood_bank"](around:${radiusMeters},${latitude},${longitude});
      node["amenity"="blood_bank"](around:${radiusMeters},${latitude},${longitude});
      way["healthcare"="blood_bank"](around:${radiusMeters},${latitude},${longitude});
    );
    out center 25;
  `;

  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!response.ok) {
    throw new Error(`Live hospital lookup failed (HTTP ${response.status}).`);
  }

  const json = await response.json();
  const elements = Array.isArray(json?.elements) ? json.elements : [];

  const seenNames = new Set<string>();
  const hospitals: NearbyHospital[] = [];

  for (const el of elements) {
    const tags = el.tags || {};
    const name = tags.name || tags["name:en"];
    if (!name) continue;

    const elLat = el.lat ?? el.center?.lat;
    const elLon = el.lon ?? el.center?.lon;
    if (typeof elLat !== "number" || typeof elLon !== "number") continue;

    const normalized = name.trim().toLowerCase();
    if (seenNames.has(normalized)) continue;
    seenNames.add(normalized);

    const isBloodBank =
      tags.healthcare === "blood_bank" || tags.amenity === "blood_bank";

    const addressParts = [
      tags["addr:housename"],
      tags["addr:street"],
      tags["addr:suburb"] || tags["addr:neighbourhood"],
      tags["addr:city"],
    ].filter(Boolean);

    const address =
      tags["addr:full"] ||
      (addressParts.length > 0 ? addressParts.join(", ") : "Nearby Medical Facility");

    hospitals.push({
      id: `${el.type}-${el.id}`,
      name: name.trim(),
      type: isBloodBank ? "Blood Bank" : "Hospital",
      address,
      phone: tags.phone || tags["contact:phone"],
      latitude: elLat,
      longitude: elLon,
      distanceKm: calculateDistanceKm(latitude, longitude, elLat, elLon),
    });
  }

  hospitals.sort((a, b) => a.distanceKm - b.distanceKm);
  return hospitals.slice(0, 12);
}

export function getDirectionsUrl(lat: number, lon: number, name: string): string {
  if (Platform.OS === "ios") {
    return `https://maps.apple.com/?daddr=${lat},${lon}&q=${encodeURIComponent(name)}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
}
