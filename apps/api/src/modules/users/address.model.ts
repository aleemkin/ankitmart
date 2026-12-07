import { model, Schema, type Types } from "mongoose";

export interface GeoPoint {
  type: "Point";
  /** GeoJSON order: [longitude, latitude]. */
  coordinates: [number, number];
}

export const geoPointSchema = new Schema<GeoPoint>(
  {
    type: { type: String, enum: ["Point"], required: true, default: "Point" },
    coordinates: { type: [Number], required: true },
  },
  { _id: false },
);

export interface AddressDoc {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  label: string;
  name: string;
  phone: string;
  line1: string;
  landmark?: string;
  pincode: string;
  location: GeoPoint;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const Address = model<AddressDoc>(
  "Address",
  new Schema<AddressDoc>(
    {
      userId: { type: Schema.Types.ObjectId, required: true, index: true },
      label: { type: String, required: true, trim: true },
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true },
      line1: { type: String, required: true, trim: true },
      landmark: { type: String, trim: true },
      pincode: { type: String, required: true },
      location: { type: geoPointSchema, required: true },
      isDefault: { type: Boolean, default: false },
    },
    { timestamps: true },
  ),
);

export const toGeoPoint = (p: { lat: number; lng: number }): GeoPoint => ({
  type: "Point",
  coordinates: [p.lng, p.lat],
});

export const fromGeoPoint = (p: GeoPoint): { lat: number; lng: number } => ({
  lat: p.coordinates[1],
  lng: p.coordinates[0],
});
