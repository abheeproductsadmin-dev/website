export type OrderStatus =
  | 'pending_whatsapp'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'dispatched'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';

export type DeliveryStatus =
  | 'awaiting_dispatch'
  | 'picked_up'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'returned';

export type HeatLevel = 'None' | 'Mild' | 'Medium' | 'Hot' | 'Extra Hot';

export interface Category {
  id: string;
  name: string;
  sinhalaName: string;
  slug: string;
  description: string;
  imageUrl: string;
  accentColor: string;
  tintBg: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductVariant {
  id: string;
  productId: string;
  label: string;
  weightGrams: number;
  priceLkr: number;
  compareAtPriceLkr?: number | null;
  sku: string;
  stockQuantity: number;
  isAvailable: boolean;
  sortOrder: number;
}

export interface ProductImage {
  id: string;
  productId: string;
  imageUrl: string;
  altText: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface Product {
  id: string;
  categoryId: string;
  categorySlug?: string;
  categoryName?: string;
  name: string;
  sinhalaName: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  ingredients: string;
  storageInstructions: string;
  heatLevel: HeatLevel;
  dishTags: string[];
  sku: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isBestseller: boolean;
  isNewArrival: boolean;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
  variants: ProductVariant[];
  images: ProductImage[];
}

export interface CartItem {
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  variantLabel: string;
  unitPriceLkr: number;
  quantity: number;
  maxStock: number;
  imageUrl: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string | null;
  variantId: string | null;
  productName: string;
  variantLabel: string;
  unitPriceLkr: number;
  quantity: number;
  lineTotalLkr: number;
}

export interface CourierDetails {
  orderId: string;
  courierCompany: string;
  trackingNumber: string;
  dispatchDate: string;
  deliveryStatus: DeliveryStatus;
  deliveryNotes: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  clientRequestId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  city: string;
  district: string;
  postalCode: string;
  deliveryInstructions: string;
  subtotalLkr: number;
  deliveryChargeLkr: number;
  totalLkr: number;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  whatsappMessage: string;
  whatsappUrl: string;
  whatsappOpenedAt: string | null;
  internalNotes?: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  courier: CourierDetails;
}

export interface SiteSettings {
  id: string;
  brandName: string;
  logoUrl: string;
  whatsappNumber: string;
  phoneNumber: string;
  email: string;
  businessAddress: string;
  deliveryChargeLkr: number;
  /** Orders with a subtotal at or above this get free delivery. null = no free delivery. */
  freeDeliveryThresholdLkr: number | null;
  deliveryNote: string;
  announcementBar: string;
  heroHeadline: string;
  heroSubheadline: string;
  promoTitle: string;
  promoSubtitle: string;
  socialFacebook: string;
  socialInstagram: string;
  socialTiktok: string;
  aboutStory: string;
  /** When false the checkout is paused (e.g. holidays) and customers are sent to WhatsApp. */
  ordersEnabled: boolean;
  updatedAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  createdAt: string;
}


export interface CheckoutFormInput {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  city: string;
  district: string;
  postalCode?: string;
  deliveryInstructions?: string;
}
