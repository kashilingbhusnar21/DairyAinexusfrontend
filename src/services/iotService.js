import api from "./api";

/**
 * Service for Machine-to-Machine (M2M) IoT Ingestion & Device Provisioning.
 */
export async function emitIoTTelemetry(payload, deviceKey = "D360-BOX-001") {
  const headers = {
    "X-Device-Key": deviceKey,
  };
  const response = await api.post("/iot/milk-intake", payload, { headers });
  return response.data;
}

export async function checkIoTHealth() {
  const response = await api.get("/iot/health");
  return response.data;
}

export async function claimIoTDevice(deviceKey, deviceName = "") {
  const response = await api.post("/iot/devices/claim", {
    deviceKey: deviceKey.trim().toUpperCase(),
    deviceName: deviceName.trim() || undefined,
  });
  return response.data;
}

export async function listMyIoTDevices() {
  const response = await api.get("/iot/devices");
  return response.data;
}

export async function unpairIoTDevice(deviceId) {
  await api.delete(`/iot/devices/${deviceId}`);
}

export async function checkIoTDeviceStatus(deviceKey) {
  const response = await api.get("/iot/devices/status", {
    headers: { "X-Device-Key": deviceKey },
  });
  return response.data;
}
