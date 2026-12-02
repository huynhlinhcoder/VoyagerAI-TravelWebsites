/**
 * Export a trip's itinerary as GPX or KML.
 */

const escapeXml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/**
 * Generate GPX waypoints/tracks from a trip.
 * trip.itinerary[].stops[].location must have coordinates.
 */
const exportGPX = (trip) => {
  const waypoints = [];
  const trackPoints = [];

  for (const day of trip.itinerary || []) {
    for (const stop of day.stops || []) {
      const coords = stop.location?.coordinates || stop.place?.location?.coordinates;
      if (!coords || coords.length !== 2) continue;
      const [lng, lat] = coords;
      const name = escapeXml(stop.name || 'Stop');
      waypoints.push(
        `  <wpt lat="${lat}" lon="${lng}"><name>${name}</name><desc>Day ${day.day}${stop.startTime ? ` at ${stop.startTime}` : ''}</desc></wpt>`
      );
      trackPoints.push(`      <trkpt lat="${lat}" lon="${lng}"><name>${name}</name></trkpt>`);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="VoyagerAI" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${escapeXml(trip.title || 'Trip')}</name></metadata>
${waypoints.join('\n')}
  <trk><name>${escapeXml(trip.title || 'Trip')}</name>
    <trkseg>
${trackPoints.join('\n')}
    </trkseg>
  </trk>
</gpx>`;
};

/**
 * Generate KML from a trip.
 */
const exportKML = (trip) => {
  const placemarks = [];
  const coordinates = [];

  for (const day of trip.itinerary || []) {
    for (const stop of day.stops || []) {
      const coords = stop.location?.coordinates || stop.place?.location?.coordinates;
      if (!coords || coords.length !== 2) continue;
      const [lng, lat] = coords;
      const name = escapeXml(stop.name || 'Stop');
      placemarks.push(
        `    <Placemark><name>${name}</name><description>Day ${day.day}${stop.startTime ? ` at ${stop.startTime}` : ''}</description><Point><coordinates>${lng},${lat},0</coordinates></Point></Placemark>`
      );
      coordinates.push(`${lng},${lat},0`);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${escapeXml(trip.title || 'Trip')}</name>
${placemarks.join('\n')}
    <Placemark><name>Route</name><LineString><coordinates>${coordinates.join(' ')}</coordinates></LineString></Placemark>
  </Document>
</kml>`;
};

module.exports = { exportGPX, exportKML };
