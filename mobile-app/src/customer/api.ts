import apiClient from "@/services/apiClient";

export type Category = { id: string; name: string; slug: string };

export type ProductSummary = {
  id: string;
  name: string;
  brand: string | null;
  mrp: number | null;
  price: number;
  image_urls: string[];
  category_id: string;
  in_stock: boolean;
};

export type Variant = { id: string; size: string; color: string; sku: string; stock_qty: number };

export type ProductDetail = ProductSummary & {
  description: string;
  material: string | null;
  care_instructions: string | null;
  dispatch_days: number | null;
  variants: Variant[];
};

export type ProductPage = { items: ProductSummary[]; total: number; page: number; page_size: number };

export type Profile = {
  id: string;
  mobile: string;
  email: string | null;
  full_name: string | null;
  role: string;
};

export type Address = {
  id: string;
  label: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
};

export type AddressInput = Omit<Address, "id">;

export type WishlistItem = {
  variant_id: string;
  product_id: string;
  product_name: string;
  price: number;
  image_url: string | null;
  size: string;
  color: string;
  in_stock: boolean;
};

export type ProductQuery = {
  category?: string;
  size?: string;
  sort?: "newest" | "price_asc" | "price_desc";
  page?: number;
  page_size?: number;
};

export const customerApi = {
  categories: async () => (await apiClient.get<Category[]>("/categories")).data,

  products: async (params: ProductQuery) =>
    (await apiClient.get<ProductPage>("/products", { params })).data,

  search: async (q: string, page: number) =>
    (await apiClient.get<ProductPage>("/products/search", { params: { q, page } })).data,

  product: async (id: string) => (await apiClient.get<ProductDetail>(`/products/${id}`)).data,

  profile: async () => (await apiClient.get<Profile>("/customers/profile")).data,

  updateProfile: async (body: { full_name?: string; email?: string }) =>
    (await apiClient.put<Profile>("/customers/profile", body)).data,

  addresses: async () => (await apiClient.get<Address[]>("/customers/addresses")).data,

  createAddress: async (body: Omit<AddressInput, "id">) =>
    (await apiClient.post<Address>("/customers/addresses", body)).data,

  updateAddress: async (id: string, body: Omit<AddressInput, "id">) =>
    (await apiClient.put<Address>(`/customers/addresses/${id}`, body)).data,

  deleteAddress: async (id: string) => {
    await apiClient.delete(`/customers/addresses/${id}`);
  },

  wishlist: async () => (await apiClient.get<WishlistItem[]>("/customers/wishlist")).data,

  addToWishlist: async (variantId: string) => {
    await apiClient.post("/customers/wishlist", { variant_id: variantId });
  },

  removeFromWishlist: async (variantId: string) => {
    await apiClient.delete(`/customers/wishlist/${variantId}`);
  },
};
