import axiosInstance from './axiosInstance';

export function vehicleImageSrc(vehicle) {
  const vehicleId = vehicle?.vehicle_id ?? vehicle?.id;
  if (!vehicle?.has_image || vehicleId == null) return null;
  return `${axiosInstance.defaults.baseURL}/vehicles/${vehicleId}/image`;
}
