const { getRoute, calculateTravelCost } = require('./directionsService');
const { getPlacesByDestination } = require('./googlePlacesService');
const { generateItinerary } = require('./aiItineraryService');

const BUDGET_THRESHOLD = 0.10; // 10%
const MAX_RECONCILE_RETRIES = 2;

/**
 * Recompute real cost from Place + Directions data.
 * If cost is off > 10% from budget, re-prompt AI (max 2 retries).
 * Returns the best itinerary result + warnings.
 */
const reconcileBudget = async ({
  destination,
  destinationId,
  budget,
  numDays,
  currency = 'VND',
  preferences,
  aiResult,
}) => {
  const warnings = [];
  let currentResult = aiResult;

  for (let attempt = 0; attempt <= MAX_RECONCILE_RETRIES; attempt++) {
    const realCost = await computeRealCost(currentResult);

    const deviation = Math.abs(realCost.total - budget) / budget;

    if (realCost.total <= budget || deviation <= BUDGET_THRESHOLD) {
      // Within threshold — accept
      return {
        itinerary: applyRealCosts(currentResult, realCost),
        estimatedCost: realCost.total,
        withinBudget: realCost.total <= budget,
        deviation: Math.round(deviation * 100),
        warnings,
        attempts: attempt + 1,
      };
    }

    // Over budget and beyond threshold
    if (attempt < MAX_RECONCILE_RETRIES) {
      warnings.push(
        `Attempt ${attempt + 1}: AI cost ${realCost.total} ${currency} exceeds budget ${budget} ${currency} by ${Math.round(deviation * 100)}%. Re-prompting.`
      );

      // Re-generate with tighter budget hint
      try {
        currentResult = await generateItinerary({
          destination,
          destinationId,
          budget: Math.round(budget * 0.9), // ask AI for 90% of budget to leave margin
          numDays,
          currency,
          preferences: {
            ...preferences,
            budgetNote: `Previous plan cost ${realCost.total} ${currency} which exceeded the ${budget} ${currency} budget. Please reduce costs.`,
          },
        });
      } catch (error) {
        warnings.push(`Re-prompt failed: ${error.message}`);
        break;
      }
    }
  }

  // After max retries, return closest result with warning
  const finalCost = await computeRealCost(currentResult);
  warnings.push(
    `Could not bring cost within budget after ${MAX_RECONCILE_RETRIES + 1} attempts. Returning closest result.`
  );

  return {
    itinerary: applyRealCosts(currentResult, finalCost),
    estimatedCost: finalCost.total,
    withinBudget: finalCost.total <= budget,
    deviation: Math.round((Math.abs(finalCost.total - budget) / budget) * 100),
    warnings,
    attempts: MAX_RECONCILE_RETRIES + 1,
  };
};

/**
 * Compute real cost using directions between consecutive stops.
 */
const computeRealCost = async (aiResult) => {
  let total = 0;
  const dayCosts = [];

  for (const day of aiResult.itinerary) {
    let dayTotal = 0;
    const stopCosts = [];

    for (let i = 0; i < day.stops.length; i++) {
      const stop = day.stops[i];
      // Activity cost from AI estimate (we trust this for entry fees etc.)
      const activityCost = stop.estimatedCost || 0;
      let travelCost = 0;

      // Calculate travel cost from previous stop
      if (i > 0 && stop.location && day.stops[i - 1].location) {
        const prevStop = day.stops[i - 1];
        const prevCoords = {
          lat: prevStop.location.coordinates[1],
          lng: prevStop.location.coordinates[0],
        };
        const currCoords = {
          lat: stop.location.coordinates[1],
          lng: stop.location.coordinates[0],
        };

        try {
          const route = await getRoute(prevCoords, currCoords, {
            mode: stop.travelMode || 'driving',
          });
          if (route) {
            travelCost = route.travelCost;
          }
        } catch {
          // Fallback: estimate from straight-line distance
          const dist = haversine(prevCoords, currCoords);
          travelCost = calculateTravelCost(dist, stop.travelMode || 'driving');
        }
      }

      stopCosts.push({ activityCost, travelCost });
      dayTotal += activityCost + travelCost;
    }

    dayCosts.push({ day: day.day, dayTotal, stopCosts });
    total += dayTotal;
  }

  return { total: Math.round(total), dayCosts };
};

/**
 * Apply real travel costs back into the itinerary structure.
 */
const applyRealCosts = (aiResult, realCost) => {
  const result = JSON.parse(JSON.stringify(aiResult));

  for (let d = 0; d < result.itinerary.length; d++) {
    const day = result.itinerary[d];
    const dayCost = realCost.dayCosts[d];
    if (!dayCost) continue;

    let dayTotal = 0;
    for (let s = 0; s < day.stops.length; s++) {
      const sc = dayCost.stopCosts[s];
      if (sc) {
        day.stops[s].travelCostFromPrev = sc.travelCost;
        dayTotal += sc.activityCost + sc.travelCost;
      }
    }
    day.dayCost = dayTotal;
  }

  result.totalEstimatedCost = realCost.total;
  return result;
};

/**
 * Haversine distance in km between two { lat, lng } points.
 */
const haversine = (a, b) => {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sin2 =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(sin2), Math.sqrt(1 - sin2));
};

/**
 * Check if budget is too low for any meaningful trip.
 */
const validateBudget = (budget, numDays) => {
  // Minimum ~100,000 VND per day as a sanity check
  const MIN_PER_DAY = 100000;
  if (budget < numDays * MIN_PER_DAY) {
    return {
      valid: false,
      message: `Budget of ${budget} VND for ${numDays} days is too low. Minimum recommended: ${numDays * MIN_PER_DAY} VND.`,
    };
  }
  return { valid: true };
};

module.exports = { reconcileBudget, computeRealCost, validateBudget };
