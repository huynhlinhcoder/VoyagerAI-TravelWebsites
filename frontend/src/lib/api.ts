import axios from "axios";

/**
 * The Vite proxy handles /api in development; VITE_API_URL lets deployments
 * point the UI at a separate API host (for example https://api.example.com/api).
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

export const getStoredAccessToken = () =>
  localStorage.getItem("route-access-token") || sessionStorage.getItem("route-access-token");

api.interceptors.request.use((config) => {
  const token = getStoredAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    // Access tokens expire after 15 minutes. The refresh token is httpOnly, so
    // only the API can read it; retry the original request once after rotation.
    if (error.response?.status === 401 && !originalRequest?._retry && !originalRequest?.url?.includes("/auth/refresh")) {
      originalRequest._retry = true;
      try {
        const { data } = await axios.post<{ accessToken: string }>(
          `${api.defaults.baseURL}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const storage = sessionStorage.getItem("route-access-token") && !localStorage.getItem("route-access-token") ? sessionStorage : localStorage;
        storage.setItem("route-access-token", data.accessToken);
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(originalRequest);
      } catch {
        localStorage.removeItem("route-access-token");
        sessionStorage.removeItem("route-access-token");
      }
    }
    const message = error.response?.data?.message;
    return Promise.reject(new Error(message || "Không thể kết nối tới máy chủ. Vui lòng thử lại."));
  }
);

export type ApiUser = {
  _id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: string;
  emailVerified: boolean;
};

export type AuthResponse = { accessToken: string; user: ApiUser };

export type NotificationItem = {
  _id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  readAt?: string | null;
  createdAt: string;
};

export const authApi = {
  login: (email: string, password: string, rememberMe = true) =>
    api.post<AuthResponse>("/auth/login", { email, password, rememberMe }).then((r) => r.data),
  register: (
    name: string,
    email: string,
    password: string,
    accountType: "user" | "guide" = "user",
    guideProfile?: { bio: string; languages: string[]; pricePerDayVnd: number }
  ) => api.post<AuthResponse>("/auth/register", { name, email, password, accountType, guideProfile }).then((r) => r.data),
  me: () => api.get<{ user: ApiUser }>("/auth/me").then((r) => r.data.user),
  logout: () => api.post("/auth/logout"),
  resendVerification: () => api.post("/auth/resend-verification"),
};

export const notificationsApi = {
  list: () => api.get<{ notifications: NotificationItem[]; unreadCount: number }>('/notifications').then((r) => r.data),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const usersApi = {
  me: () => api.get<{ user: ApiUser }>("/users/me").then((r) => r.data.user),
  update: (payload: { name: string }) =>
    api.put<{ user: ApiUser }>("/users/me", payload).then((r) => r.data.user),
  updateAvatar: (file: File) => {
    const body = new FormData();
    body.append("image", file);
    return api.put<{ user: ApiUser }>("/users/me/avatar", body).then((r) => r.data.user);
  },
};

export const mediaApi = {
  upload: (file: File, folder = "misc") => {
    const body = new FormData();
    body.append("image", file);
    return api.post<{ url: string; publicId: string }>(`/media/upload?folder=${folder}`, body).then((r) => r.data);
  },
};

export type DestinationListItem = {
  _id: string;
  slug: string;
  name: string;
  country?: string;
  region?: string;
  coverImage?: string;
};

export const destinationsApi = {
  list: (params?: { search?: string; page?: number; limit?: number }) =>
    api
      .get<{ destinations: DestinationListItem[]; total: number }>("/destinations", { params: { limit: 100, ...params } })
      .then((r) => r.data),
  get: (slug: string) => api.get<{ destination: unknown }>(`/destinations/${slug}`).then((r) => r.data),
};

export const toursApi = {
  list: () => api.get<{ tours: unknown[] }>("/tours").then((r) => r.data),
  get: (id: string) => api.get<{ tour: unknown }>(`/tours/${id}`).then((r) => r.data),
};

export const guidesApi = {
  list: (params?: { search?: string; destination?: string }) =>
    api.get<{ guides: unknown[] }>("/guides", { params }).then((r) => r.data),
  get: (id: string) => api.get<{ profile: unknown }>(`/guides/${id}`).then((r) => r.data),
};

export const eventsApi = {
  list: (params?: { destination?: string; category?: string; month?: number; page?: number; limit?: number }) =>
    api.get<{ events: unknown[]; message: string; total: number; page: number; limit: number; pages: number }>("/events", { params }).then((r) => r.data),
  categories: () => api.get<{ categories: string[] }>("/events/categories").then((r) => r.data),
  get: (id: string) => api.get<{ event: unknown }>(`/events/${id}`).then((r) => r.data),
};

export const tourRegistrationsApi = {
  create: (payload: { tourId: string; scheduledDateId: string; numSeats: number; gateway?: string }) =>
    api.post<{ registration: unknown; redirectUrl?: string }>("/tour-registrations", payload).then((r) => r.data),
  mine: () => api.get<{ registrations: unknown[]; total: number }>("/tour-registrations/my").then((r) => r.data),
  cancel: (id: string) => api.put(`/tour-registrations/${id}/cancel`),
};

export const paymentsApi = {
  plans: () => api.get<{ plans: unknown[] }>("/payments/plans").then((r) => r.data),
  create: (plan: string, gateway = "vnpay") =>
    api.post<{ redirectUrl?: string }>("/payments/create", { plan, gateway }).then((r) => r.data),
  mine: () => api.get<{ transactions: unknown[]; total: number }>("/payments/my").then((r) => r.data),
};

export const expensesApi = {
  list: (tripId: string) => api.get<{ expenses: unknown[]; totals: { total: number; count: number }; budget?: number; overBudget?: boolean; paceWarning?: string | null }>("/expenses", { params: { tripId, limit: 50 } }).then((r) => r.data),
  summary: (tripId: string) => api.get<{ byCategory: unknown[]; totals: { total: number; count: number }; budget?: number; estimatedCost?: number }>("/expenses/summary", { params: { tripId } }).then((r) => r.data),
  create: (payload: { tripId: string; category: string; amount: number; currency: string; description?: string; date?: string }) => api.post<{ expense: unknown }>("/expenses", payload).then((r) => r.data),
  remove: (id: string) => api.delete(`/expenses/${id}`),
};

export const tripToolsApi = {
  weather: (tripId: string) => api.get<{ forecast: unknown[]; message?: string }>("/weather", { params: { tripId } }).then((r) => r.data),
  packingList: (tripId: string) => api.get<{ packingList: unknown[] }>("/packing-list", { params: { tripId } }).then((r) => r.data),
  emergency: (tripId: string) => api.get<{ numbers: unknown; nearestHospital?: unknown; nearestPharmacy?: unknown }>("/sos", { params: { tripId } }).then((r) => r.data),
};

export const reviewsApi = {
  list: (targetType: "place" | "event" | "guide" | "tour", targetId: string) =>
    api.get<{ reviews: unknown[]; avgRating: number; count: number }>("/reviews", { params: { targetType, targetId, limit: 20 } }).then((r) => r.data),
  create: (payload: { targetType: "place" | "event" | "guide" | "tour"; targetId: string; rating: number; comment: string }) =>
    api.post<{ review: unknown }>("/reviews", payload).then((r) => r.data),
};

export const tripsApi = {
  mine: () => api.get<{ trips: unknown[] }>("/trips").then((r) => r.data),
  public: () => api.get<{ trips: unknown[] }>("/trips/public").then((r) => r.data),
  create: (payload: { destinationId: string; budget: number; numDays: number; startDate?: string; title?: string }) =>
    api.post<{ trip: unknown }>("/trips", payload).then((r) => r.data),
  get: <T>(id: string) =>
    api.get<{ trip: T; access?: "owner" | "member" }>(`/trips/${id}`).then((r) => r.data),
  update: <T>(id: string, payload: unknown) =>
    api.put<{ trip: T }>(`/trips/${id}`, payload).then((r) => r.data),
  remove: (id: string) => api.delete(`/trips/${id}`),
};

export type AdminDashboardStats = {
  users: number;
  trips: number;
  transactions: number;
  revenue: number;
  guidesPending: number;
  guidesApproved: number;
  toursPublished: number;
  tourRegistrationsConfirmed: number;
};

export const adminApi = {
  dashboard: () => api.get<{ stats: AdminDashboardStats }>("/admin/dashboard").then((r) => r.data),
  users: (params?: { role?: string; page?: number; limit?: number }) =>
    api.get<{ users: unknown[]; total: number }>("/admin/users", { params: { limit: 100, ...params } }).then((r) => r.data),
  lockUser: (id: string) => api.put(`/admin/users/${id}/lock`),
  unlockUser: (id: string) => api.put(`/admin/users/${id}/unlock`),
  deleteUser: (id: string) => api.delete(`/admin/users/${id}`),
  guides: (status = "all") =>
    api.get<{ applications: unknown[]; total: number }>(`/admin/guides?status=${status}&limit=100`).then((r) => r.data),
  approveGuide: (id: string) => api.put(`/admin/guides/${id}/approve`),
  rejectGuide: (id: string, reason: string) => api.put(`/admin/guides/${id}/reject`, { reason }),
  destinations: () => api.get<{ destinations: unknown[] }>("/admin/destinations?limit=100").then((r) => r.data),
  createDestination: (payload: unknown) => api.post("/admin/destinations", payload),
  updateDestination: (id: string, payload: unknown) => api.put(`/admin/destinations/${id}`, payload),
  deleteDestination: (id: string) => api.delete(`/admin/destinations/${id}`),
  events: () => api.get<{ events: unknown[] }>("/admin/events?limit=100").then((r) => r.data),
  createEvent: (payload: unknown) => api.post("/admin/events", payload),
  updateEvent: (id: string, payload: unknown) => api.put(`/admin/events/${id}`, payload),
  deleteEvent: (id: string) => api.delete(`/admin/events/${id}`),
  places: () => api.get<{ places: unknown[] }>("/admin/places?limit=100").then((r) => r.data),
  createPlace: (payload: unknown) => api.post("/admin/places", payload),
  updatePlace: (id: string, payload: unknown) => api.put(`/admin/places/${id}`, payload),
  deletePlace: (id: string) => api.delete(`/admin/places/${id}`),
  tours: () => api.get<{ tours: unknown[] }>("/admin/tours").then((r) => r.data),
  unpublishTour: (id: string, reason: string) => api.put(`/admin/tours/${id}/unpublish`, { reason }),
  releaseTour: (id: string) => api.put(`/admin/tours/${id}/release`),
  deleteTour: (id: string) => api.delete(`/admin/tours/${id}`),
  tourReports: () => api.get<{ reports: unknown[] }>("/admin/tour-reports").then((r) => r.data),
  resolveTourReport: (id: string, action: "dismiss" | "unpublish") =>
    api.put(`/admin/tour-reports/${id}/resolve`, { action }),
  transactions: (params?: { status?: string; page?: number; limit?: number }) =>
    api
      .get<{ transactions: unknown[]; total: number }>("/admin/transactions", { params: { limit: 50, ...params } })
      .then((r) => r.data),
};

export const guideApi = {
  apply: (payload: unknown) => api.post("/guides/apply", payload).then((r) => r.data),
  me: () => api.get<{ profile: GuideProfileData }>("/guides/me").then((r) => r.data),
  updateMe: (payload: unknown) => api.put<{ profile: GuideProfileData }>("/guides/me", payload).then((r) => r.data),
  dashboard: () => api.get<GuideDashboard>("/guides/me/dashboard").then((r) => r.data),
  messages: (status?: string) =>
    api.get<{ messages: GuideMessageItem[] }>("/guides/me/messages", { params: status ? { status } : {} }).then((r) => r.data),
  replyMessage: (id: string, answer: string) => api.put(`/guides/me/messages/${id}`, { answer }),
};

export const guideBookingsApi = {
  incoming: (status?: string) =>
    api
      .get<{ bookings: GuideBookingItem[] }>("/guide-bookings/incoming", { params: status ? { status } : {} })
      .then((r) => r.data),
  respond: (id: string, action: "accept" | "decline", declineReason?: string) =>
    api.put(`/guide-bookings/${id}/respond`, { action, declineReason }),
  complete: (id: string) => api.put(`/guide-bookings/${id}/complete`),
  cancel: (id: string) => api.put(`/guide-bookings/${id}/cancel`),
};

export const guideToursApi = {
  mine: () => api.get<{ tours: GuideTourItem[] }>("/tours/mine").then((r) => r.data),
  get: (id: string) => api.get<{ tour: GuideTourItem }>(`/tours/${id}`).then((r) => r.data),
  create: (payload: unknown) => api.post<{ tour: GuideTourItem }>("/tours", payload).then((r) => r.data),
  update: (id: string, payload: unknown) => api.put<{ tour: GuideTourItem }>(`/tours/${id}`, payload).then((r) => r.data),
  setStatus: (id: string, status: "draft" | "published") =>
    api.put<{ tour: GuideTourItem }>(`/tours/${id}/status`, { status }),
  remove: (id: string) => api.delete(`/tours/${id}`),
  roster: (id: string) =>
    api.get<{ tour: GuideTourItem; roster: TourRosterGroup[] }>(`/tours/${id}/roster`).then((r) => r.data),
  markAttendance: (tourId: string, registrationId: string, attendance: "attended" | "no_show") =>
    api.put(`/tours/${tourId}/roster/${registrationId}/attendance`, { attendance }),
};

export type GuideNamedRef = {
  _id: string;
  name?: string;
  email?: string;
  avatarUrl?: string;
  slug?: string;
  title?: string;
};

export type GuideBookingItem = {
  _id: string;
  status: string;
  startDate: string;
  endDate: string;
  numDays: number;
  pricePerDayVnd: number;
  totalCostVnd: number;
  message?: string;
  declineReason?: string;
  createdAt?: string;
  user?: GuideNamedRef;
  trip?: {
    _id: string;
    title?: string;
    numDays?: number;
    startDate?: string;
    destination?: GuideNamedRef | string;
  };
};

export type TourScheduledDate = {
  _id?: string;
  date: string;
  seatsBooked?: number;
  remainingSeats?: number;
};

export type GuideTourItem = {
  _id: string;
  title: string;
  description?: string;
  destinationSlug?: string;
  durationDays: number;
  pricePerPersonVnd: number;
  maxParticipants: number;
  status: "draft" | "published";
  coverPhotoUrl?: string;
  coverPhotoPublicId?: string;
  itineraryOutline?: string[];
  scheduledDates?: TourScheduledDate[];
  updatedAt?: string;
  stats?: { avgRating?: number; reviewCount?: number };
};

export type TourRosterRegistrant = {
  registrationId: string;
  user: GuideNamedRef | null;
  numSeats: number;
  status: string;
  attendance?: string;
};

export type TourRosterGroup = {
  scheduledDateId: string;
  scheduledDate: string;
  registrants: TourRosterRegistrant[];
  totalSeats: number;
};

export type GuideMessageItem = {
  _id: string;
  question: string;
  answer?: string;
  status: string;
  createdAt: string;
  fromUser?: GuideNamedRef;
  trip?: { _id: string; title?: string };
};

export type GuideAchievement = {
  title: string;
  issuer?: string;
  year?: number;
  proofImageUrl?: string;
};

export type GuideCertificationImage = {
  url: string;
  publicId?: string;
};

export type GuideProfileData = {
  _id: string;
  bio?: string;
  languages?: string[];
  destinations?: GuideNamedRef[];
  pricePerDayVnd?: number;
  status?: string;
  rejectionReason?: string;
  achievements?: GuideAchievement[];
  certificationImages?: GuideCertificationImage[];
  responseRate?: number | null;
  user?: GuideNamedRef;
  stats?: {
    avgRating?: number;
    reviewCount?: number;
    completedBookings?: number;
    completedTours?: number;
    acceptedCount?: number;
    declinedCount?: number;
  };
};

export type GuideDashboard = {
  profile: GuideProfileData;
  bookings: { pending: GuideBookingItem[]; accepted: GuideBookingItem[]; past: GuideBookingItem[] };
  tours: GuideTourItem[];
  pendingMessages: GuideMessageItem[];
  rating: { avg: number; count: number; responseRate: number | null };
};
