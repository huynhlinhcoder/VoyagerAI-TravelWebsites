# Plan: AI Travel-Budget + Local-Events Platform

## Stack
Backend: Node.js+Express+Mongoose(MongoDB). Frontend: React+Vite. AI: Groq API (env `GROQ_API_KEY`, user supplies later, never hardcode). Places/routes: Google Places API + Directions/Distance Matrix. Events: mixed sources (see OQ1). Payment: TBD (see OQ2). Media: Cloudinary (env `CLOUDINARY_CLOUD_NAME`/`CLOUDINARY_API_KEY`/`CLOUDINARY_API_SECRET`, user supplies later). Auth: JWT+refresh, roles **user / guide / admin** (guide = hướng dẫn viên, xem Phase 8).

## Architecture rules
1. Vertical slice per task (schema+API+UI together), not horizontal layers.
2. AI Itinerary logic isolated in `aiItineraryService.js` — never call Groq directly from controllers.
3. Cache Google Places/Events results in Mongo (TTL 7-30d) — don't re-hit external API per view.
4. Budget flow: AI proposes → backend recomputes real cost from Place/Directions data → if off >10%, re-prompt AI (max 2 retries) → never trust AI's own cost estimate as final.
5. Payments: async via webhook only, verify signature, never confirm synchronously in the create-order request.
6. Admin = role middleware `requireRole('admin')` on shared backend, no separate service.
7. All image upload flows go through one shared `mediaService.js` (Cloudinary), never call Cloudinary SDK directly from controllers — one place to control folder structure, size/type limits, and signed-upload logic.
8. Roles are additive, not hierarchical: `guide` is not "between" user and admin — a guide is a user with an approved `GuideProfile` attached; role check middleware supports `requireRole(['guide','admin'])` style arrays where a route allows more than one role.
9. Two distinct guide-interaction models, don't conflate them: (a) **private accompaniment** — user books a guide 1-on-1 for their own AI-planned trip (`GuideBooking`, T47); (b) **packaged tour marketplace** — guide creates a reusable tour product with fixed dates/capacity that any number of users can register+pay for (`GuideTour`+`TourRegistration`, T51-T53). Different models, different capacity rules, don't reuse one schema for both.
10. Platform is always the payment intermediary for tour registrations (T53) — money flows user→platform→guide (via existing T17 payment rails + webhook confirmation), never a direct off-platform payment link between user and guide. This is what "hệ thống đóng vai trò trung gian" means technically: escrow-style confirm-then-release, not just a listings board.

## Task format
`ID | Title | Deps | Files | Scope | AC (acceptance criteria, terse)`
Scope: XS(1 file) S(1-2) M(3-5) L(5-8, should split) XL(must split).
Verification default unless noted: integration test for API tasks, manual click-through for UI tasks.

---

## Phase 0 — Foundation
| ID | Title | Deps | Files | Scope | AC |
|---|---|---|---|---|---|
| T1 | Repo init | — | `backend/server.js`,`backend/config/db.js`,`frontend/vite.config.js`,`.env.example` | S | dev script runs both apps; Mongo connects; `.env.example` lists MONGO_URI/JWT_SECRET/GROQ_API_KEY/GOOGLE_PLACES_API_KEY; `GET /api/health`→200 |
| T2 | Core models | T1 | `models/{User,Destination,Place,Event,Trip}.js` | M | required-field validation; `User.role` enum `['user','guide','admin']` default `'user'`; `User.avatarUrl` field; Trip has budget/estimatedCost/itinerary[]/status; `Destination.photos[]`/`Place.photos[]`/`Event.posterUrl` fields (Cloudinary URLs, populated later via T41); geo 2dsphere index on Place.location; event.date & destination.slug indexed |

**Checkpoint 0:** server+DB stable, model tests pass, review before Phase 1.

## Phase 1 — Auth
| ID | Title | Deps | Files | Scope | AC |
|---|---|---|---|---|---|
| T3 | Register/Login JWT | T2 | `controllers/authController.js`,`middleware/auth.js`,`routes/auth.js` | S | dup email rejected; wrong pw→401; token decodes userId+role; register always creates role `'user'` (role never settable by client — `guide`/`admin` only via T44/T21 flows) |
| T4 | Auth UI | T3 | `pages/{Login,Register}.jsx`,`context/AuthContext.jsx` | M | login→redirect+show user; unauth access→redirect `/login`; UI reads `user.role` to branch nav (user/guide/admin see different menus) |
| T5 | Role middleware | T3 | `middleware/role.js` | XS | `requireRole('admin')` and `requireRole(['guide','admin'])` (array form) both work; non-matching role→403 |

**Checkpoint 1:** register/login/logout e2e, role gating tested, review before Phase 2.

## Phase 2 — Core Feature 1: AI Budget Itinerary
| ID | Title | Deps | Files | Scope | AC |
|---|---|---|---|---|---|
| T6 | Google Places integration | T2 | `services/googlePlacesService.js`,`jobs/refreshPlacesCache.js` | M | returns places w/ coords+price_level+rating; writes/updates Mongo cache, reads cache if fresh; handles rate-limit/bad-key w/o crash |
| T7 | Directions/cost calc | T6 | `services/directionsService.js`,`config/travelCostRates.js` | S | distance(km)+duration(min) between 2 coords; configurable cost-per-mode table |
| T8 | AI Itinerary Engine | T6,T7 | `services/aiItineraryService.js`,`prompts/itineraryPrompt.js` | L (split if needed) | input `{destination,budget,numDays,preferences}`; output valid JSON per fixed schema (safe parse); prompt restricts AI to supplied place list only; max 2 retries on bad schema |
| T9 | Budget reconciler | T8 | `services/budgetReconciler.js` | M | recompute real cost from Place+Directions data (don't trust AI number); re-prompt if >10% off; after max retries return closest result + explicit warning; too-low budget → graceful message not 500 |
| T10 | Trip API | T9,T3 | `controllers/tripController.js`,`routes/trips.js` | S | POST/GET /api/trips, GET /api/trips/:id; owner/admin-only read |
| T11 | Create-trip UI | T10 | `pages/CreateTrip.jsx`,`components/PlaceAutocomplete.jsx` | M | Places autocomplete works; submit shows loading→result page |
| T12 | Trip detail UI (map+timeline) | T11 | `pages/TripDetail.jsx`,`components/TripMap.jsx` | M | map markers in correct order; cost vs budget shown (progress/badge); each stop shows `Place.photos[0]` (Cloudinary URL) if present, graceful fallback placeholder if not |

**Checkpoint 2:** full flow budget→AI→map works e2e; cost matches budget within threshold on 3+ cases; review AI output quality before Phase 3.

## Phase 3 — Core Feature 2: Local Events
| ID | Title | Deps | Files | Scope | AC |
|---|---|---|---|---|---|
| T13 | Event source integration | T2 | `services/eventService.js`,`jobs/refreshEventsCache.js` | M (may→L, split per source) | returns events by destination+month; category/date/venue/source fields; empty array not error when no data |
| T14 | Events API | T13 | `controllers/eventController.js`,`routes/events.js` | S | `GET /api/events?destination=&month=&category=` filters correctly; paginated |
| T15 | Events UI | T14 | `pages/DestinationEvents.jsx`,`components/EventCalendar.jsx` | M | month/category filter updates w/o reload; click→detail |
| T16 | AI itinerary + events tie-in (optional) | T8,T13 | `prompts/itineraryPrompt.js`(ext),`aiItineraryService.js` | S | AI may suggest matching event if date overlaps + budget allows |

**Checkpoint 3:** events browsing works fully; review before Phase 4.

## Phase 4 — Payments
| ID | Title | Deps | Files | Scope | AC |
|---|---|---|---|---|---|
| T17 | Payment gateway integration | T3 | `services/paymentService.js`,`controllers/paymentController.js`,`models/Transaction.js` | L→split: **17a** create txn+redirect, **17b** webhook handling | txn created, redirects correctly; webhook updates order/plan status; handles failed/expired payment |
| T18 | Pricing/payment UI | T17 | `pages/{Pricing,PaymentResult}.jsx` | M | shows correct current plan; benefits applied immediately post-payment |

**Checkpoint 4:** sandbox payment flow e2e, webhook correct; security review (no secret key in frontend) before Phase 5.

## Phase 5 — Admin
| ID | Title | Deps | Files | Scope | AC |
|---|---|---|---|---|---|
| T19 | Destination/Place CRUD (admin) | T5,T6,T41 | `controllers/admin/destinationAdminController.js`,`pages/admin/Destinations.jsx` | M | admin-only; full CRUD + validation; upload/replace photos via `mediaService` (T41), old Cloudinary asset deleted on replace |
| T20 | Event CRUD (admin) | T5,T13,T41 | `controllers/admin/eventAdminController.js`,`pages/admin/Events.jsx` | M | admin adds/edits/deletes events w/ correct destination/category/date — critical since VN festivals/spiritual events lack good APIs; poster image upload via `mediaService` (T41) |
| T21 | User/transaction admin | T5,T17 | `controllers/admin/userAdminController.js`,`pages/admin/Dashboard.jsx` | M | list+lock users; dashboard stats match DB |

**Checkpoint 5:** admin CRUD works, role-secured; review before Phase 6.

## Phase 6 — Polish & Deploy
| ID | Title | Deps | Files | Scope | AC |
|---|---|---|---|---|---|
| T22 | Favorites/trip history | T10 | `tripController.js`(ext),`pages/MyTrips.jsx` | S | full personal-trip CRUD |
| T23 | Place/Event/Guide reviews | T6,T13,T43 | `models/Review.js`,`controllers/reviewController.js` | M | review tied to user; `targetType` enum `['place','event','guide']`; avg rating shown; up to 3 photos per review via `mediaService` (T41) |
| T24 | Perf & security hardening | all APIs | `middleware/{rateLimit,validate}.js` | M | rate-limit blocks spam on `/api/trips`; every endpoint validated (Joi/Zod) |
| T25 | Deployment | T24 | `deploy/`, CI config | M | live on domain w/ HTTPS; prod env vars not in git |

**Checkpoint 6:** all AC met, stable in prod, final review.

## Phase 7 — Add-on Features (independent, parallelizable, pick as needed)
| ID | Title | Deps | Files | Scope | AC |
|---|---|---|---|---|---|
| T26 | Trip chatbot (Claude) | T6,T12 | `services/chatAssistantService.js`,`routes/chat.js`,`components/TripChatWidget.jsx` | M | answers grounded in cached Place data (hours, coords), no invented info when data missing; nearby-place Qs (ATM etc.) trigger live Nearby Search; per-user rate limit |
| T27 | Dietary filter (vegan/halal/allergy) | T8,T11 | `models/Trip.js`(ext),`prompts/itineraryPrompt.js`(ext),`pages/CreateTrip.jsx`(ext) | S | selected diet → all suggested places match (verify 3+ cases); multi-select supported |
| T28 | Seasonal/festival proactive suggestions | T13,T11 | `controllers/homeController.js`,`components/SeasonalSuggestions.jsx` | S | homepage list reflects current month, no past events; click prefills CreateTrip destination |
| T29 | i18n (VI/EN) | T4 | `frontend/i18n/`,`locales/{vi,en}.json`,`middleware/locale.js` | M | UI switches fully w/o reload; AI output (itinerary/chat) respects selected locale via prompt |
| T30 | Public trips + share/copy | T10,T23 | `tripController.js`(ext),`Trip.js`(add `isPublic`),`pages/PublicTrips.jsx` | M | private by default; public view is read-only for others; "copy" creates new trip owned by copier |
| T31 | Expense tracking vs budget | T10,T41 | `models/Expense.js`,`controllers/expenseController.js`,`components/ExpenseTracker.jsx` | M | adding expense updates running total instantly; over-budget/over-pace warning shown; receipt photo uploaded via `mediaService` (T41), stored as `receiptImageUrl`; OCR (if built, see OQ6) always requires manual confirm before save |
| T32 | Expense summary report | T31 | `pages/TripReport.jsx`,`components/ExpenseChart.jsx` | S | chart shows planned vs actual per category correctly |
| T33 | SOS/emergency info | T6,T12 | `components/SOSButton.jsx`,`services/emergencyInfoService.js`,`config/emergencyNumbers.js` | S | shows fixed national emergency numbers (VN: 113/114/115); nearest hospital via Places when available |
| T34 | Real-time itinerary re-plan | T8,T9,T12 | `aiItineraryService.js`(ext),`tripController.js`(ext) | M | changing one stop only recalculates remaining stops; remaining budget re-validated same as original |
| T35 | Offline map export | T12 | `services/offlineMapExportService.js`,`components/OfflineMapButton.jsx` | M | GPX/KML export opens correctly in external map apps; tile-cache (heavier) deferred until real demand confirmed |
| T36 | Group budget sharing | T10,T3 | `models/TripMember.js`,`controllers/tripMemberController.js`,`components/GroupBudget.jsx` | M | invite via link, acceptance attaches member to trip; group total = sum of contributions, shown per member |
| T37 | Compare 3 itinerary options | T8,T9,T11 | `aiItineraryService.js`(ext, parallel gen),`components/TripOptionsCompare.jsx` | M | 3 distinct options (budget/balanced/comfort), all within budget; only chosen one persisted; use `Promise.all` to cut latency |
| T38 | Flight/hotel price watch | T2 | `models/PriceWatch.js`,`jobs/priceCheckJob.js`,`services/notificationService.js` | L→split **38a** price API integration, **38b** cron+threshold check, **38c** notify | user creates watch (destination+dates); cron detects price drop, sends notification (email min.) — **blocked on OQ5**, defer if unresolved |
| T39 | Packing list | T8, T40(optional) | `services/packingListService.js`,`components/PackingList.jsx` | S | grouped list scaled to trip type+days; user can check off items |
| T40 | Weather forecast | T8 | `services/weatherService.js`,`components/WeatherForecast.jsx` | S | daily forecast shown for trip dates; rainy forecast biases AI toward indoor spots (test case) |

**Checkpoint 7:** each shipped add-on works standalone, doesn't break core flows; re-prioritize remaining items before further release.

---

## Phase 8 — Media Upload & Hướng Dẫn Viên (Guide role)
| ID | Title | Deps | Files | Scope | AC |
|---|---|---|---|---|---|
| T41 | Cloudinary media service (foundation) | T1 | `services/mediaService.js`,`middleware/upload.js` (multer memory storage),`config/cloudinary.js` | M | `uploadImage(buffer, folder)`→returns `{url, publicId}`; `deleteImage(publicId)`; enforces max size (e.g. 5MB) + type whitelist (jpg/png/webp) before upload; folder convention `travel-app/{avatars\|places\|events\|receipts\|guides\|reviews}`; upload failure returns clear error, doesn't crash request |
| T42 | Generic image upload endpoint | T41,T3 | `controllers/mediaController.js`,`routes/media.js` | S | `POST /api/media/upload` (auth required, multipart/form-data, field `image`+`folder`) → `{url, publicId}`; rejects non-image mimetypes and oversized files w/ 400, not 500 |
| T43 | User avatar upload | T41,T3 | `controllers/userController.js`(ext),`components/AvatarUploader.jsx` | S | user uploads/replaces own avatar; old Cloudinary asset deleted on replace; avatar shown in nav/profile |
| T44 | Guide application & GuideProfile model | T2,T41 | `models/GuideProfile.js`,`controllers/guideController.js`,`routes/guides.js` | M | `POST /api/guides/apply` (any logged-in user) creates `GuideProfile{bio,languages[],destinations[],pricePerDayVnd,certificationImages[],achievements[],status:'pending'}`; `achievements[]` = `{title,issuer,year,proofImageUrl?}` (e.g. "Chứng chỉ HDV Quốc tế — Tổng cục Du lịch — 2022") shown on public profile so users can judge credibility; user's `role` stays `'user'` until approved — role flips to `'guide'` only after admin approval (T45), never client-settable |
| T45 | Admin approve/reject guide applications | T5,T44 | `controllers/admin/guideAdminController.js`,`pages/admin/GuideApplications.jsx` | M | admin lists pending applications incl. certification images; approve→sets `User.role='guide'`+`GuideProfile.status='approved'`; reject→status `'rejected'`+reason, role unchanged; rejected user can re-apply |
| T46 | Guide directory & profile UI | T44,T45 | `pages/{Guides,GuideProfile}.jsx`,`components/GuideCard.jsx` | M | public list of **approved** guides only, filterable by destination/language/price range; profile shows bio, avatar, languages, achievements list, rating (from T48/T55), price, and (once T51 exists) list of their published tours |
| T47 | Book a guide privately for my own trip | T10,T44 | `models/GuideBooking.js`,`controllers/guideBookingController.js`,`components/BookGuideButton.jsx` | M | trip owner requests a guide (from directory or auto-suggested by destination match) to accompany their own **already-created** AI trip, for a date range; guide accepts/declines from own dashboard; accepted booking cost auto-added into `Trip.estimatedCost`/budget reconciliation (reuses T9 logic, doesn't bypass it). **Distinct from T51-T53**: this is 1-on-1 accompaniment on a trip the user already planned, not a guide's own packaged tour |
| T48 | Guide dashboard | T5,T47 | `pages/guide/Dashboard.jsx`,`controllers/guideController.js`(ext) | M | guide-only route (`requireRole(['guide'])`); shows own private bookings (T47, pending/accepted/past) **and** own tours (T51, once built) in one place; own profile edit (bio/price/photos/achievements via T41); own rating from reviews (T23) |
| T49 | Guide as chatbot fallback (extends T26) | T26,T47 | `services/chatAssistantService.js`(ext) | S | if trip has an accepted guide booking, chatbot offers "hỏi hướng dẫn viên" option that forwards the question as a message to the assigned guide instead of/alongside the AI answer |
| T50 | Guide credibility signals on profile | T44,T45,T55 | `models/GuideProfile.js`(ext),`components/GuideAchievements.jsx` | S | profile aggregates: verified badge (from T45 approval), avg rating across both `GuideBooking` reviews and `GuideTour` reviews (T55), total completed bookings/tours count, response rate (accepted/(accepted+declined) from T47/T54) — gives users enough signal to choose confidently |
| T51 | Guide creates own packaged tour (GuideTour) | T44,T45,T41 | `models/GuideTour.js`,`controllers/guideTourController.js`,`pages/guide/{MyTours,EditTour}.jsx` | M | only approved guides (`requireRole(['guide'])`) can create; `GuideTour{title,description,destinationSlug,itineraryOutline[],durationDays,pricePerPersonVnd,maxParticipants,coverPhotoUrl,scheduledDates[],status:'draft'\|'published'}`; guide can publish/unpublish own tour; draft tours not visible in public listing (T52) |
| T52 | Public tour marketplace listing & detail | T51 | `pages/{Tours,TourDetail}.jsx`,`components/TourCard.jsx` | M | browse/filter published tours by destination/date-range/price/guide-language; detail page shows itinerary outline, guide's mini-profile card (links to T46), remaining seats per scheduled date |
| T53 | Tour registration (booking + payment via platform) | T52,T17 | `models/TourRegistration.js`,`controllers/tourRegistrationController.js`,`components/RegisterTourButton.jsx` | M | user picks a `scheduledDate` + `numSeats`, pays through platform (reuses T17 payment flow — **system is the intermediary/escrow, never direct guide↔user payment**); registration blocked if `numSeats` > remaining capacity for that date; webhook-confirmed payment flips registration to `confirmed`; cancellation policy enforced server-side (not just UI-hidden) |
| T54 | Guide tour roster management | T5,T51,T53 | `pages/guide/TourRoster.jsx`,`controllers/guideTourController.js`(ext) | S | guide sees list of confirmed registrants per scheduled tour date (name, seat count, contact — no raw payment details); can mark attendance/no-show after the date passes |
| T55 | Tour reviews (extends T23) | T53 | `models/Review.js`(ext, `targetType` add `'tour'`) | S | only users with a `confirmed` `TourRegistration` for a past date can review that specific tour instance; feeds into guide rating aggregation (T50) |

**Checkpoint 8:** image upload works across all surfaces that reference it (T12,T19,T20,T23,T31,T43,T44); guide application→approval→private-booking(T47)→review flow works e2e; **and separately**, guide→create tour(T51)→publish→user browses(T52)→registers+pays(T53)→guide sees roster(T54)→post-tour review(T55) works e2e with a seeded guide account; review before wider release.

---

## Risks
|---|---|---|
| AI invents prices/places | High | Prompt restricted to real Place list (T8); backend recomputes cost (T9) |
| No good event API for VN festivals/spiritual events | High | Manual admin entry (T20) instead of relying solely on external API |
| Google Places/Claude API cost scales with users | Med | Caching (T6,T13), rate limiting (T24), free-tier trip-generation cap |
| Google Places pricing gaps/inaccuracy in VN | Med | Admin manual price override (T19) |
| Payment webhook spoofing | High | Verify signature per gateway docs; reject unsigned requests |
| Scope too large for one pass | Med | Phased checkpoints; MVP achievable by end of Phase 3; Phase 7 fully optional/parallel |
| Repeated AI calls (T26,T34,T37) inflate Claude cost | Med | Per-user rate caps, cache repeat chatbot answers, parallelize (not reduce) calls |
| No approved flight/hotel price API (T38) | Med | Defer T38 until partner API approved; doesn't block other phases |
| OCR misreads receipt amounts (T31) | Low-Med | Always require manual confirm/edit before saving |
| Offline tile-cache (T35) storage/infra heavy | Med | Ship GPX/KML export first; invest in tile cache only if demand proven |
| Unmoderated image uploads (T41/T42) could carry inappropriate/illegal content | Med-High | Size/type whitelist at upload; consider Cloudinary's built-in moderation add-on or manual admin review queue for public-facing images (place/event/guide photos) before OQ8 is resolved |
| Fake/unverified guides damage trust | High | Role only flips to `guide` after explicit admin approval (T45) with certification images reviewed; never self-service |
| Guide booking cost silently breaks budget accuracy | Med | Booking cost must flow through the same budget reconciler (T9) as everything else, not added as a separate untracked line item |
| Cloudinary free-tier quota/cost scales with users | Med | Enforce size limits at upload (T41); monitor usage; consider image transformation/compression on upload |
| Guide overbooks a tour date beyond `maxParticipants` (race condition on concurrent registrations, T53) | Med-High | Use an atomic Mongo update (`findOneAndUpdate` with capacity check in the query filter, not read-then-write) when decrementing remaining seats |
| User pays for a tour, guide cancels last-minute | Med | Server-side cancellation policy + refund path through the same payment gateway (T17), not manual/ad-hoc refunds |
| Guide lists a tour they can't actually deliver / fake achievements (T44/T51) | Med-High | Admin approval gate (T45) stays required before `guide` role is granted; consider periodic re-review or reporting mechanism for published tours (flag for OQ11) |

## Open Questions (OQ)
1. Event data source: which intl API (Ticketmaster/Eventbrite) for concerts? OK relying mainly on admin manual entry (T20) for VN festivals/spiritual events?
2. Payment gateway: VNPay/Momo, Stripe, or both?
3. Monetization model: subscription, per-trip fee, or free (drop Phase 4)?
4. Geographic scope: Vietnam-only or international? (affects currency/i18n)
5. Flight/hotel price API for T38 (Skyscanner/Amadeus/Booking affiliate) — needs partner approval lead time
6. Receipt OCR for T31: Google Vision OCR, or manual entry only for v1?
7. Initial i18n languages for T29: VI+EN only, or more at launch?
8. Image moderation for T41/T42: manual admin review queue for public images, Cloudinary auto-moderation add-on, or none for v1 (accept the risk short-term)?
9. Guide verification (T44/T45): what proof is required beyond uploaded certification images (govt ID? tour-guide license number lookup?) — affects how much to trust "approved" status.
10. Guide monetization: does the platform take a commission on `GuideBooking` (T47) **and/or** `GuideTour` registrations (T53), and what %? Affects T53's payment-split logic.
11. Cancellation/refund policy for tour registrations (T53): how many days before `scheduledDate` is a full refund allowed? Who absorbs a late guide-side cancellation — platform or guide?
12. Reporting mechanism for published tours/guides: can users flag a tour as misleading/fake post-publication, or does it rely solely on admin's initial approval (T45)?
