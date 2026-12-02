import apiClient from "@/services/apiClient";

export type SellerStatus = "PENDING" | "APPROVED" | "REJECTED";

export type SellerProfile = {
  id: string;
  business_name: string;
  shop_name: string;
  shop_description: string;
  gst_number: string | null;
  pan_number: string | null;
  address_line1: string;
  city: string;
  state: string;
  pincode: string;
  status: SellerStatus;
  rejection_reason: string | null;
};

export type SellerRegisterInput = {
  business_name: string;
  shop_name: string;
  shop_description: string;
  gst_number?: string;
  pan_number?: string;
  address_line1: string;
  city: string;
  state: string;
  pincode: string;
};

export type SellerProfileUpdate = Partial<Pick<SellerProfile, "shop_name" | "shop_description" | "address_line1" | "city" | "state" | "pincode">>;

export type Variant = { id: string; size: string; color: string; sku: string; stock_qty: number };

export const GST_RATES = [0, 5, 12, 18, 28] as const;
export type GstRate = (typeof GST_RATES)[number];

export type SellerProduct = {
  id: string;
  name: string;
  brand: string | null;
  description: string;
  mrp: number | null;
  price: number;
  gst_rate: GstRate | null;
  hsn_code: string | null;
  material: string | null;
  care_instructions: string | null;
  dispatch_days: number | null;
  image_urls: string[];
  category_id: string;
  is_active: boolean;
  variants: Variant[];
};

export type ProductDetailsInput = {
  name: string;
  brand: string;
  description: string;
  category_id: string;
  mrp: number;
  price: number;
  gst_rate: GstRate;
  hsn_code: string;
  material: string;
  care_instructions: string;
  dispatch_days: number;
  image_urls: string[];
};

export type ProductInput = ProductDetailsInput & {
  variants: { size: string; color: string; stock_qty: number }[];
};

export type ProductUpdate = Partial<ProductDetailsInput> & { is_active?: boolean };

export type PickedImage = { uri: string; fileName?: string | null; mimeType?: string | null };

export type InventoryRow = {
  variant_id: string;
  product_id: string;
  product_name: string;
  product_active: boolean;
  size: string;
  color: string;
  sku: string;
  stock_qty: number;
  low_stock: boolean;
};

export const sellerApi = {
  profile: async () => (await apiClient.get<SellerProfile>("/sellers/profile")).data,

  register: async (body: SellerRegisterInput) =>
    (await apiClient.post<SellerProfile>("/sellers/register", body)).data,

  updateProfile: async (body: SellerProfileUpdate) =>
    (await apiClient.put<SellerProfile>("/sellers/profile", body)).data,

  products: async () => (await apiClient.get<SellerProduct[]>("/sellers/products")).data,

  product: async (id: string) => (await apiClient.get<SellerProduct>(`/sellers/products/${id}`)).data,

  createProduct: async (body: ProductInput) =>
    (await apiClient.post<SellerProduct>("/sellers/products", body)).data,

  updateProduct: async (id: string, body: ProductUpdate) =>
    (await apiClient.put<SellerProduct>(`/sellers/products/${id}`, body)).data,

  deactivateProduct: async (id: string) => {
    await apiClient.delete(`/sellers/products/${id}`);
  },

  addVariant: async (productId: string, body: { size: string; color: string; stock_qty: number }) =>
    (await apiClient.post<SellerProduct>(`/sellers/products/${productId}/variants`, body)).data,

  setStock: async (productId: string, variantId: string, stock_qty: number) => {
    await apiClient.put(`/sellers/products/${productId}/variants/${variantId}/stock`, { stock_qty });
  },

  inventory: async () => (await apiClient.get<InventoryRow[]>("/sellers/inventory")).data,

  uploadProductImage: async (image: PickedImage): Promise<string> => {
    const form = new FormData();
    form.append("file", {
      uri: image.uri,
      name: image.fileName ?? "photo.jpg",
      type: image.mimeType ?? "image/jpeg",
    } as any);
    const { data } = await apiClient.post<{ url: string }>("/sellers/uploads/product-image", form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 60000,
    });
    return data.url;
  },
};
