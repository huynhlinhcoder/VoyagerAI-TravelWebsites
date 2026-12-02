const { buildItineraryPrompt, ITINERARY_SCHEMA } = require('../prompts/itineraryPrompt');
const { getPlacesByDestination } = require('./googlePlacesService');
const { getEventsByDateRange } = require('./eventService');

const MAX_RETRIES = 2;

/**
 * Call Groq API to generate an itinerary.
 * Retries on invalid JSON schema (max 2).
 */
const generateItinerary = async ({ destination, destinationId, budget, numDays, currency = 'VND', preferences, startDate }) => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY is not configured');

  const places = await getPlacesByDestination(destinationId, { limit: 50 });
  if (places.length === 0) {
    throw new Error('No cached places for this destination. Run place search first.');
  }

  // Fetch events overlapping the trip dates (T16)
  let events = [];
  if (startDate) {
    const endDate = new Date(new Date(startDate).getTime() + numDays * 86400000);
    try {
      events = await getEventsByDateRange(destinationId, new Date(startDate), endDate);
    } catch {
      // Events are optional — don't fail if unavailable
    }
  }

  const { systemPrompt, userPrompt } = buildItineraryPrompt({
    destination,
    budget,
    numDays,
    currency,
    preferences,
    places,
    events,
  });

  let lastError = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ];

    if (attempt > 0 && lastError) {
      messages.push({
        role: 'assistant',
        content: 'I apologize for the error. Let me fix the output.',
      });
      messages.push({
        role: 'user',
        content: `Your previous response had this issue: ${lastError}. Please output valid JSON matching the schema exactly. Only use places from the provided list.`,
      });
    }

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        max_tokens: 4096,
        messages,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Groq API error ${res.status}: ${errBody}`);
    }

    const data = await res.json();
    const text = data.choices?.[0]?.message?.content || '';

    const parsed = safeParse(text);
    if (!parsed) {
      lastError = 'Response was not valid JSON';
      continue;
    }

    const validation = validateSchema(parsed);
    if (!validation.valid) {
      lastError = validation.error;
      continue;
    }

    // Validate all placeIndex references are within range
    const invalidRefs = findInvalidPlaceRefs(parsed, places.length);
    if (invalidRefs.length > 0) {
      lastError = `Invalid placeIndex references: ${invalidRefs.join(', ')}. Must be 1-${places.length}`;
      continue;
    }

    // Attach place ObjectIds to the result
    const enriched = enrichWithPlaceIds(parsed, places);
    return enriched;
  }

  throw new Error(`AI failed to produce valid itinerary after ${MAX_RETRIES + 1} attempts. Last error: ${lastError}`);
};

/**
 * Safely parse JSON from AI output (handles markdown fences).
 */
const safeParse = (text) => {
  let cleaned = text.trim();
  // Strip markdown code fences
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
};

/**
 * Validate parsed output against the expected schema (lightweight).
 */
const validateSchema = (obj) => {
  if (!obj.itinerary || !Array.isArray(obj.itinerary)) {
    return { valid: false, error: 'Missing or invalid "itinerary" array' };
  }
  for (const day of obj.itinerary) {
    if (typeof day.day !== 'number') {
      return { valid: false, error: 'Each day must have a numeric "day" field' };
    }
    if (!Array.isArray(day.stops)) {
      return { valid: false, error: `Day ${day.day} missing "stops" array` };
    }
    for (const stop of day.stops) {
      if (typeof stop.placeIndex !== 'number') {
        return { valid: false, error: `Stop "${stop.name}" missing numeric placeIndex` };
      }
      if (typeof stop.estimatedCost !== 'number') {
        return { valid: false, error: `Stop "${stop.name}" missing numeric estimatedCost` };
      }
    }
  }
  return { valid: true };
};

const findInvalidPlaceRefs = (parsed, maxIndex) => {
  const invalid = [];
  for (const day of parsed.itinerary) {
    for (const stop of day.stops) {
      if (stop.placeIndex < 1 || stop.placeIndex > maxIndex) {
        invalid.push(stop.placeIndex);
      }
    }
  }
  return invalid;
};

const enrichWithPlaceIds = (parsed, places) => {
  const enriched = { ...parsed };
  for (const day of enriched.itinerary) {
    for (const stop of day.stops) {
      const place = places[stop.placeIndex - 1];
      if (place) {
        stop.placeId = place._id;
        stop.location = place.location;
      }
    }
  }
  return enriched;
};

module.exports = { generateItinerary, replanFromStop, generateMultipleOptions };

/**
 * T34 — Real-time re-plan: only recalculate remaining stops from a given point.
 * Preserves completed stops, regenerates the rest with the remaining budget.
 */
async function replanFromStop({ trip, fromDay, fromStopIndex, changedPreferences }) {
  const completedDays = trip.itinerary.slice(0, fromDay - 1);
  const currentDay = trip.itinerary[fromDay - 1];
  const completedStopsThisDay = currentDay ? currentDay.stops.slice(0, fromStopIndex) : [];

  const spentSoFar = calculateSpent(completedDays, completedStopsThisDay);
  const remainingBudget = Math.max(0, trip.budget - spentSoFar);
  const remainingDays = trip.numDays - fromDay + 1;

  if (remainingBudget <= 0) {
    throw new Error('No remaining budget to re-plan');
  }

  // Generate new plan for remaining days with remaining budget
  const newPlan = await generateItinerary({
    destination: trip.destination.name || 'Unknown',
    destinationId: trip.destination._id || trip.destination,
    budget: remainingBudget,
    numDays: remainingDays,
    currency: trip.currency,
    preferences: { ...trip.preferences, ...(changedPreferences || {}) },
  });

  // Merge: keep completed + prepend to new
  const mergedItinerary = [...completedDays];
  if (completedStopsThisDay.length > 0 && newPlan.itinerary[0]) {
    mergedItinerary.push({
      day: fromDay,
      stops: [...completedStopsThisDay, ...newPlan.itinerary[0].stops],
    });
    // Renumber remaining days
    for (let i = 1; i < newPlan.itinerary.length; i++) {
      mergedItinerary.push({ ...newPlan.itinerary[i], day: fromDay + i });
    }
  } else {
    for (let i = 0; i < newPlan.itinerary.length; i++) {
      mergedItinerary.push({ ...newPlan.itinerary[i], day: fromDay + i });
    }
  }

  return { itinerary: mergedItinerary, totalEstimatedCost: newPlan.totalEstimatedCost + spentSoFar };
}

/**
 * T37 — Compare 3 itinerary options (budget/balanced/comfort) in parallel.
 */
async function generateMultipleOptions({ destination, destinationId, budget, numDays, currency, preferences }) {
  const variants = [
    { style: 'budget', prefs: { ...preferences, style: 'budget-focused, cheapest options' } },
    { style: 'balanced', prefs: { ...preferences, style: 'balanced comfort vs cost' } },
    { style: 'comfort', prefs: { ...preferences, style: 'comfort-focused, premium options' } },
  ];

  const results = await Promise.all(
    variants.map((v) =>
      generateItinerary({
        destination,
        destinationId,
        budget,
        numDays,
        currency,
        preferences: v.prefs,
      })
        .then((r) => ({ style: v.style, itinerary: r }))
        .catch((e) => ({ style: v.style, error: e.message }))
    )
  );

  return results;
}

function calculateSpent(days, currentDayStops) {
  let total = 0;
  for (const d of days) {
    for (const s of d.stops || []) {
      total += (s.estimatedCost || 0) + (s.travelCostFromPrev || 0);
    }
  }
  for (const s of currentDayStops || []) {
    total += (s.estimatedCost || 0) + (s.travelCostFromPrev || 0);
  }
  return total;
}
