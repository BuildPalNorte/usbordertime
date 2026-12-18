import { adminSectionMetadata } from "@/lib/admin-routes";
import type { Metadata } from "next";

export const instant = false;

export function generateMetadata(): Metadata {
  return adminSectionMetadata("businesses");
}

export default function AdminBusinessesPage() {
  return null;
}
