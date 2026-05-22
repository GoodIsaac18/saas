"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { uploadFileToR2 } from "@/lib/r2";

function readText(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function readNumber(formData: FormData, name: string) {
  const value = Number(readText(formData, name));
  return Number.isFinite(value) ? value : 0;
}

function normalizeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function createProductAction(formData: FormData) {
  const { profile } = await getCurrentProfile();
  if (!profile?.tenant_id) {
    redirect("/dashboard?error=no-tenant");
  }

  const name = readText(formData, "name");
  const slug = normalizeSlug(readText(formData, "slug") || name);
  const description = readText(formData, "description");
  const price = readNumber(formData, "price");
  const currency = readText(formData, "currency") || "USD";
  const sku = readText(formData, "sku");
  const stock = Math.trunc(readNumber(formData, "stock"));
  const isActive = readText(formData, "isActive") !== "false";
  const imageFile = formData.get("image") as File | null;

  let imageUrl: string | null = null;
  let images: string[] = [];

  if (imageFile && imageFile.size > 0) {
    const uploaded = await uploadFileToR2({
      file: imageFile,
      folder: `tenants/${profile.tenant_id}/products`,
      filename: imageFile.name
    });

    imageUrl = uploaded.url;
    images = [uploaded.url];
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("products").insert({
    tenant_id: profile.tenant_id,
    name,
    slug,
    description,
    price,
    currency,
    sku,
    stock,
    image_url: imageUrl,
    images,
    metadata: {},
    is_active: isActive
  });

  if (error) {
    redirect(`/dashboard/products?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/dashboard/products");
}

export async function updateProductAction(formData: FormData) {
  const { profile } = await getCurrentProfile();
  if (!profile?.tenant_id) {
    redirect("/dashboard?error=no-tenant");
  }

  const id = readText(formData, "id");
  const name = readText(formData, "name");
  const slug = normalizeSlug(readText(formData, "slug") || name);
  const description = readText(formData, "description");
  const price = readNumber(formData, "price");
  const currency = readText(formData, "currency") || "USD";
  const sku = readText(formData, "sku");
  const stock = Math.trunc(readNumber(formData, "stock"));
  const isActive = readText(formData, "isActive") !== "false";
  const imageFile = formData.get("image") as File | null;

  let patch: Record<string, unknown> = {
    name,
    slug,
    description,
    price,
    currency,
    sku,
    stock,
    is_active: isActive
  };

  if (imageFile && imageFile.size > 0) {
    const uploaded = await uploadFileToR2({
      file: imageFile,
      folder: `tenants/${profile.tenant_id}/products`,
      filename: imageFile.name
    });

    patch = {
      ...patch,
      image_url: uploaded.url,
      images: [uploaded.url]
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("products")
    .update(patch)
    .eq("id", id)
    .eq("tenant_id", profile.tenant_id);

  if (error) {
    redirect(`/dashboard/products?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/dashboard/products");
}

export async function deleteProductAction(formData: FormData) {
  const { profile } = await getCurrentProfile();
  if (!profile?.tenant_id) {
    redirect("/dashboard?error=no-tenant");
  }

  const id = readText(formData, "id");
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("products").delete().eq("id", id).eq("tenant_id", profile.tenant_id);

  if (error) {
    redirect(`/dashboard/products?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/dashboard/products");
}