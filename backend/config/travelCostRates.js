/**
 * Configurable cost-per-mode table.
 * Costs in VND per km. Adjust as needed.
 */
const travelCostRates = {
  driving: {
    perKm: 5000,
    label: 'Taxi / Car',
  },
  motorcycle: {
    perKm: 2000,
    label: 'Xe ôm / Grab Bike',
  },
  transit: {
    perKm: 1000,
    label: 'Bus / Public Transit',
  },
  walking: {
    perKm: 0,
    label: 'Walking',
  },
  bicycling: {
    perKm: 0,
    label: 'Bicycling',
  },
};

module.exports = travelCostRates;
