const { getNearbyPlaces, getPlacesByDestination } = require('./googlePlacesService');
const GuideBooking = require('../models/GuideBooking');
const GuideMessage = require('../models/GuideMessage');

/**
 * Chat assistant grounded in cached Place data.
 * No invented info when data missing. Nearby-place Qs trigger live Nearby Search.
 *
 * T49: if the trip has an accepted guide booking and the client requests
 * forwardToGuide, the question is stored as a GuideMessage for the guide.
 */
const chatWithAssistant = async ({
  tripId,
  destinationId,
  question,
  tripContext,
  userId,
  forwardToGuide = false,
}) => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY is not configured');

  const places = await getPlacesByDestination(destinationId, { limit: 30 });
  const placeInfo = places
    .map(
      (p) =>
        `- ${p.name}: ${p.address || 'N/A'}, rating ${p.rating ?? 'N/A'}, types: ${(p.types || []).slice(0, 3).join(',')}`
    )
    .join('\n');

  const nearbyKeywords = [
    'atm',
    'hospital',
    'pharmacy',
    'police',
    'gas station',
    'convenience store',
    'gần đây',
    'gần nhất',
  ];
  const isNearbyQ = nearbyKeywords.some((kw) =>
    question.toLowerCase().includes(kw)
  );

  let nearbyInfo = '';
  if (isNearbyQ && tripContext?.currentLocation) {
    try {
      const nearby = await getNearbyPlaces(
        tripContext.currentLocation.lat,
        tripContext.currentLocation.lng,
        destinationId,
        { radiusMeters: 3000, maxResults: 5 }
      );
      nearbyInfo = nearby
        .map((p) => `- ${p.name}: ${p.address || 'N/A'}, ${p.types?.join(',')}`)
        .join('\n');
    } catch {
      nearbyInfo = '(Nearby search unavailable)';
    }
  }

  // --- T49: accepted private guide on this trip? ---
  let acceptedBooking = null;
  if (tripId) {
    acceptedBooking = await GuideBooking.findOne({
      trip: tripId,
      status: 'accepted',
    }).populate('guide', 'name');
  }

  const guideOption = acceptedBooking
    ? {
        available: true,
        guideId: acceptedBooking.guide._id,
        guideName: acceptedBooking.guide.name,
        bookingId: acceptedBooking._id,
        hint: 'You can set forwardToGuide=true to also send this question to your guide.',
      }
    : { available: false };

  let guideMessage = null;
  if (forwardToGuide) {
    if (!acceptedBooking) {
      const err = new Error('No accepted guide booking on this trip');
      err.status = 400;
      throw err;
    }
    if (!userId) {
      const err = new Error('userId required to forward to guide');
      err.status = 400;
      throw err;
    }

    guideMessage = await GuideMessage.create({
      booking: acceptedBooking._id,
      trip: tripId,
      fromUser: userId,
      toGuide: acceptedBooking.guide._id || acceptedBooking.guide,
      question: String(question).trim(),
      status: 'pending',
    });
  }

  const systemPrompt = `You are a helpful travel assistant for a trip. Answer based ONLY on the provided place data. If you don't have information, say so — never invent details. Keep answers concise and practical.${
    acceptedBooking
      ? ` The traveler has an assigned local guide (${acceptedBooking.guide.name}). If the question needs local expertise the data cannot answer, briefly mention they can also ask their guide.`
      : ''
  }`;

  const userPrompt = `
Trip context: ${tripContext?.summary || 'No additional context'}

Cached places at destination:
${placeInfo || '(No place data available)'}

${nearbyInfo ? `Nearby search results:\n${nearbyInfo}\n` : ''}

User question: ${question}`;

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      max_tokens: 1024,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Groq API error ${res.status}: ${errBody}`);
  }

  const data = await res.json();
  return {
    answer: data.choices?.[0]?.message?.content || '',
    usedNearbySearch: isNearbyQ,
    guideOption,
    guideMessage: guideMessage
      ? {
          _id: guideMessage._id,
          status: guideMessage.status,
          question: guideMessage.question,
          createdAt: guideMessage.createdAt,
        }
      : null,
    forwardedToGuide: Boolean(guideMessage),
  };
};

/**
 * List guide replies for a trip owner (messages they sent that got answered).
 */
const getGuideRepliesForTrip = async (tripId, userId) => {
  return GuideMessage.find({
    trip: tripId,
    fromUser: userId,
  })
    .populate('toGuide', 'name avatarUrl')
    .sort({ createdAt: -1 })
    .limit(50);
};

module.exports = { chatWithAssistant, getGuideRepliesForTrip };
