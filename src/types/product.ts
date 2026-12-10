import type { Types } from "mongoose";

export interface IProductVariantOption {
  value: string;
  price?: number;
  stock?: number;
}

export interface IProductVariant {
  name: string;
  options: IProductVariantOption[];
}

export interface IProduct {
  _id: Types.ObjectId;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  subCategory: string;
  brand: string;
  images: string[];
  variants: IProductVariant[];
  rating: number;
  numReviews: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
