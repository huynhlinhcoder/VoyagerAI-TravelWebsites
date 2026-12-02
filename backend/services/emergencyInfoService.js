const emergencyNumbers = require('../config/emergencyNumbers');
const { getNearbyPlaces } = require('./googlePlacesService');

/**
 * Get emergency info for a country + nearest hospital/pharmacy.
 */
const getEmergencyInfo = async (countryCode, options = {}) => {
  const { lat, lng, destinationId } = options;
  const numbers = emergencyNumbers[countryCode] || emergencyNumbers.VN;

  let nearestHospital = null;
  let nearestPharmacy = null;

  if (lat && lng && destinationId) {
    try {
      const [hospitals, pharmacies] = await Promise.all([
        getNearbyPlaces(lat, lng, destinationId, {
          types: ['hospital'],
          radiusMeters: 5000,
          maxResults: 1,
        }),
        getNearbyPlaces(lat, lng, destinationId, {
          types: ['pharmacy'],
          radiusMeters: 3000,
          maxResults: 1,
        }),
      ]);
      nearestHospital = hospitals[0] || null;
      nearestPharmacy = pharmacies[0] || null;
    } catch {
      // Places API unavailable — still return numbers
    }
  }

  return {
    numbers,
    nearestHospital: nearestHospital
      ? { name: nearestHospital.name, address: nearestHospital.address, location: nearestHospital.location }
      : null,
    nearestPharmacy: nearestPharmacy
      ? { name: nearestPharmacy.name, address: nearestPharmacy.address, location: nearestPharmacy.location }
      : null,
  };
};

module.exports = { getEmergencyInfo };
