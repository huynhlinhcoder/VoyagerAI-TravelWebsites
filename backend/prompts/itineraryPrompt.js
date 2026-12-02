/**
 * Build the system prompt + user prompt for itinerary generation.
 * AI is restricted to only the supplied place list.
 */

const buildItineraryPrompt = ({ destination, budget, numDays, currency, preferences, places, events }) => {
  const placeList = places
    .map((p, i) => {
      const price = p.priceOverride != null ? p.priceOverride : (p.priceLevel ?? 'unknown');
      return `${i + 1}. ${p.name} | types: ${(p.types || []).join(', ')} | rating: ${p.rating ?? 'N/A'} | priceLevel: ${price} | address: ${p.address || 'N/A'}`;
    })
    .join('\n');

  const prefStr = preferences
    ? Object.entries(preferences)
        .map(([k, v]) => `${k}: ${v}`)
        .join('; ')
    : 'none';

  const eventList = (events && events.length > 0)
    ? events
        .map((e, i) => `E${i + 1}. ${e.title} | date: ${new Date(e.date).toISOString().split('T')[0]} | venue: ${e.venue || 'TBA'} | category: ${e.category || 'general'} | price: ${e.price ?? 'free'}`)
        .join('\n')
    : null;

  const systemPrompt = `You are a travel itinerary planner. You MUST only use places from the provided list below. Do NOT invent or suggest places that are not in the list. If matching local events are provided, you MAY include them if the dates overlap and budget allows. Output valid JSON only — no markdown, no explanation.`;

  const userPrompt = `Plan a ${numDays}-day trip to ${destination}.
Budget: ${budget} ${currency}
Preferences: ${prefStr}

Available places (USE ONLY THESE):
${placeList}

${eventList ? `\nLocal events happening during this period (include if date overlaps and budget allows):\n${eventList}\n` : ''}
Output a JSON object with this exact schema:
{
  "itinerary": [
    {
      "day": 1,
      "stops": [
        {
          "placeIndex": <number from the list above, 1-based>,
          "name": "<place name>",
          "startTime": "HH:MM",
          "endTime": "HH:MM",
          "estimatedCost": <number in ${currency}>,
          "travelMode": "driving|walking|motorcycle|transit",
          "notes": "<optional tip>"
        }
      ]
    }
  ],
  "totalEstimatedCost": <number>,
  "summary": "<1-2 sentence trip summary>"
}

Rules:
- Each day should have 3-6 stops.
- Total estimatedCost across all stops must not exceed the budget of ${budget} ${currency}.
- Allocate time logically (meals at meal times, attractions during the day).
- Use placeIndex to reference places from the list above.
- Do NOT include places not in the list.
- Return ONLY the JSON object, nothing else.`;

  return { systemPrompt, userPrompt };
};

const ITINERARY_SCHEMA = {
  type: 'object',
  properties: {
    itinerary: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          day: { type: 'number' },
          stops: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                placeIndex: { type: 'number' },
                name: { type: 'string' },
                startTime: { type: 'string' },
                endTime: { type: 'string' },
                estimatedCost: { type: 'number' },
                travelMode: { type: 'string' },
                notes: { type: 'string' },
              },
              required: ['placeIndex', 'name', 'startTime', 'endTime', 'estimatedCost'],
            },
          },
        },
        required: ['day', 'stops'],
      },
    },
    totalEstimatedCost: { type: 'number' },
    summary: { type: 'string' },
  },
  required: ['itinerary', 'totalEstimatedCost'],
};

module.exports = { buildItineraryPrompt, ITINERARY_SCHEMA };
