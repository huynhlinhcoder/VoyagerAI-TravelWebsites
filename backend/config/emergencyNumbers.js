/**
 * Fixed national emergency numbers and embassy contacts.
 */
const emergencyNumbers = {
  VN: {
    country: 'Vietnam',
    police: '113',
    fire: '114',
    ambulance: '115',
    general: '113',
    tourist_hotline: '1900 6060',
    embassies: {
      US: '+84-24-3850-5000',
      UK: '+84-24-3936-0500',
      AU: '+84-28-3521-8100',
    },
  },
  TH: {
    country: 'Thailand',
    police: '191',
    fire: '199',
    ambulance: '1669',
    general: '1155',
  },
  JP: {
    country: 'Japan',
    police: '110',
    fire: '119',
    ambulance: '119',
    general: '110',
  },
  KR: {
    country: 'South Korea',
    police: '112',
    fire: '119',
    ambulance: '119',
    general: '112',
  },
};

module.exports = emergencyNumbers;
