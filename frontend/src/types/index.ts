export type ServiceCategory = {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
};

export type Review = {
  id: string;
  clientName: string;
  clientAvatar?: string;
  rating: number;
  comment: string;
  date: string;
  service?: string;
};

export type Coordinates = { lat: number; lng: number };

export type Provider = {
  id: string;
  name: string;
  avatar?: string;
  rating: number;
  reviewCount: number;
  services: string[];
  serviceCategories: string[];
  location?: Coordinates;
  address?: string;
  city?: string;
  /** Em km, calculada a partir da localização do usuário. */
  distance?: number;
  bio: string;
  priceRange: { min: number; max: number };
  responseTime: string;
  completedJobs: number;
  verified: boolean;
  available: boolean;
  /** Disponível e com conta Mercado Pago conectada: só assim dá para agendar. */
  acceptingBookings: boolean;
  phone?: string;
  /** Serviços com categoria e preço (`services` traz só os nomes). */
  offers: ProviderOffer[];
  /** Só vem preenchido nos mocks; na API as avaliações são paginadas à parte. */
  reviews?: Review[];
};

/** Um serviço oferecido pelo prestador. */
export type ProviderOffer = {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  priceMin?: number;
  priceMax?: number;
};

/** Formulário de perfil do prestador (`POST`/`PUT /providers/me`). */
export type ProviderProfileInput = {
  bio: string;
  responseTime: string;
  /** `null` remove a localização (o prestador some da busca por proximidade). */
  location: Coordinates | null;
  available: boolean;
};

/** Formulário de serviço do prestador. */
export type ProviderOfferInput = Omit<ProviderOffer, 'id' | 'categoryName'>;

export type UrgencyLevel = 'normal' | 'urgente' | 'emergencia';

export type BookingStatus =
  | 'pendente'
  | 'confirmado'
  | 'em_andamento'
  | 'concluido'
  | 'cancelado';

/** O que o agendamento traz do prestador (a API não devolve o perfil completo). */
export type BookingProvider = Pick<Provider, 'id' | 'name' | 'avatar'>;

export type Booking = {
  id: string;
  provider: BookingProvider;
  clientId: string;
  clientName: string;
  service: string;
  urgency: UrgencyLevel;
  status: BookingStatus;
  /** `"2026-12-01"`; vazio quando a data fica a combinar. */
  scheduledDate: string;
  /** `"14:30"`; vazio quando o horário fica a combinar. */
  scheduledTime: string;
  address: string;
  description: string;
  estimatedPrice?: number;
  finalPrice?: number;
  createdAt: string;
  /** O cliente já avaliou o serviço. */
  reviewed: boolean;
  /** Há pagamento aprovado. O cliente paga depois do serviço concluído. */
  paid: boolean;
};

/** De que lado o usuário vê o agendamento: quem pediu ou quem atende. */
export type BookingScope = 'cliente' | 'prestador';

/** Ações do prestador sobre um pedido recebido. */
export type ProviderBookingAction = 'aceitar' | 'recusar' | 'iniciar' | 'concluir';

export type BookingListParams = {
  /** Vazio ou ausente lista todos. */
  statuses?: BookingStatus[];
  page?: number;
  size?: number;
};

export type UserType = 'cliente' | 'prestador';

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  type: UserType;
  /** Preferências de notificação (padrão: ligadas). */
  notifyPush?: boolean;
  notifyEmail?: boolean;
  address?: string;
  city?: string;
  rating?: number;
  completedJobs?: number;
  services?: string[];
};

/** Como o cliente paga: Pix no app ou cartão pelo Checkout Pro do Mercado Pago. */
export type PaymentOption = 'pix' | 'cartao';

export type PaymentStatus = 'pendente' | 'aprovado' | 'recusado' | 'estornado';

export type Payment = {
  id: string;
  bookingId: string;
  option: PaymentOption;
  status: PaymentStatus;
  amount: number;
  /** Pix copia e cola. */
  pixCode?: string;
  /** Imagem do QR Pix (PNG em Base64, sem o prefixo `data:`). */
  pixQrBase64?: string;
  /** Link do Checkout Pro. */
  checkoutUrl?: string;
  /** Validade do QR ou do link, ISO local do servidor. */
  expiresAt?: string;
};

/** Conta Mercado Pago do prestador, onde ele recebe pelos serviços. */
export type SellerAccount = {
  /** `false` enquanto a plataforma não tiver as credenciais do Mercado Pago. */
  configured: boolean;
  connected: boolean;
  liveMode?: boolean;
};

export type FilterOptions = {
  minRating: number;
  maxDistance: number;
  sortBy: 'avaliacao' | 'distancia' | 'preco';
  urgency?: UrgencyLevel;
};

export type NewBookingData = {
  providerId: string;
  service: string;
  urgency: UrgencyLevel;
  scheduledDate: string;
  scheduledTime: string;
  address: string;
  description: string;
  estimatedPrice: number;
};

/** Página carregada de uma lista paginada, já no formato do app. */
export type Page<T> = {
  items: T[];
  page: number;
  totalItems: number;
  hasMore: boolean;
};

export type ProviderSearchParams = {
  categoryId?: string | null;
  coords?: Coordinates | null;
  radiusKm?: number;
  page?: number;
  size?: number;
};

// ---- API (formato do backend) ----

export type ApiUserType = 'CLIENT' | 'PROVIDER';
export type ApiBookingStatus = 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type ApiUrgencyLevel = 'NORMAL' | 'URGENT' | 'EMERGENCY';
export type ApiPaymentMethod = 'PIX' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'BOLETO';

/** Resposta paginada do backend (`PageResponse`). */
export type ApiPage<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
};

export type ApiCategory = {
  id: number;
  name: string;
  icon: string;
  color: string;
  description: string | null;
};

export type ApiProviderService = {
  id: number;
  categoryId: number;
  categoryName: string;
  serviceName: string;
  priceMin: number | null;
  priceMax: number | null;
};

/** Resposta de `GET /providers` e `GET /providers/{id}`. */
export type ApiProvider = {
  id: string;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  responseTime: string | null;
  completedJobs: number;
  verified: boolean;
  available: boolean;
  acceptingBookings: boolean;
  rating: number;
  reviewCount: number;
  latitude: number | null;
  longitude: number | null;
  services: ApiProviderService[];
};

export type ApiReview = {
  id: string;
  bookingId: string;
  clientId: string;
  clientName: string;
  providerId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
};

/** Resposta de `GET /bookings/{id}`, `GET /bookings/client` e das alterações. */
export type ApiBooking = {
  id: string;
  clientId: string;
  clientName: string;
  providerId: string;
  providerName: string;
  providerAvatarUrl: string | null;
  categoryId: number | null;
  categoryName: string | null;
  service: string;
  urgency: ApiUrgencyLevel;
  status: ApiBookingStatus;
  scheduledDate: string | null;
  scheduledTime: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  description: string | null;
  estimatedPrice: number | null;
  finalPrice: number | null;
  paid: boolean;
  reviewed: boolean;
  createdAt: string;
};

/** Corpo de `POST /bookings`. */
export type ApiCreateBookingRequest = {
  providerId: string;
  service: string;
  urgency: ApiUrgencyLevel;
  scheduledDate?: string;
  scheduledTime?: string;
  address?: string;
  description?: string;
  estimatedPrice?: number;
};

/** Corpo de `POST`/`PUT /providers/me`. */
export type ApiProviderProfileRequest = {
  bio: string | null;
  responseTime: string | null;
  latitude: number | null;
  longitude: number | null;
  available: boolean;
};

/** Corpo de `POST /providers/me/services` e `PUT /providers/me/services/{id}`. */
export type ApiProviderServiceRequest = {
  categoryId: number;
  serviceName: string;
  priceMin: number | null;
  priceMax: number | null;
};

export type ApiPaymentStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'REFUNDED';

/** Resposta de `POST /payments` e `GET /payments/booking/{id}`. */
export type ApiPayment = {
  id: string;
  bookingId: string;
  method: ApiPaymentMethod;
  status: ApiPaymentStatus;
  amount: number;
  platformFee: number | null;
  mpPaymentId: string | null;
  mpQrCode: string | null;
  mpQrCodeBase64: string | null;
  checkoutUrl: string | null;
  expiresAt: string | null;
  createdAt: string;
};

/** Resposta de `GET /providers/me/mercadopago`. */
export type ApiSellerAccountStatus = {
  configured: boolean;
  connected: boolean;
  mpUserId: string | null;
  liveMode: boolean | null;
  connectedAt: string | null;
};

/** Resposta de `GET /users/me`. */
export type ApiUserProfile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  type: ApiUserType;
  avatarUrl: string | null;
  notifyPush: boolean;
  notifyEmail: boolean;
  createdAt: string;
};

/** Resposta de `POST /auth/register` (só cria a conta, não devolve token). */
export type ApiRegisterResponse = {
  userId: string;
  name: string;
  email: string;
  userType: ApiUserType;
};

/** Tokens OAuth2 guardados no dispositivo. */
export type TokenSet = {
  accessToken: string;
  refreshToken: string | null;
};

/** Endereço salvo do usuário (para não digitar a cada agendamento). */
export type SavedAddress = {
  id: string;
  label: string;
  street: string;
  complement?: string;
  district?: string;
  city: string;
  /** Sigla, ex.: "SP". */
  state: string;
  zipCode?: string;
  isDefault: boolean;
};

export type SavedAddressInput = Omit<SavedAddress, 'id'>;

/** Resposta de `/users/me/addresses`. */
export type ApiAddress = {
  id: string;
  label: string;
  street: string;
  complement: string | null;
  district: string | null;
  city: string;
  state: string;
  zipCode: string | null;
  isDefault: boolean;
};
