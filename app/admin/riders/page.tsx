import { adminSectionMetadata } from "@/lib/admin-routes";
import type { Metadata } from "next";

export const instant = false;

export function generateMetadata(): Metadata {
  return adminSectionMetadata("riders");
}

export default function AdminRidersPage() {
  return null;
}
