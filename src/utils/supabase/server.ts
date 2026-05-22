import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  // Do not throw here; allow code to import in environments without .env while guarding at runtime
}

export const createClient = (cookieStore?: any) => {
  // cookieStore can be the object returned by `cookies()` or a mock; guard methods
  const cookieGetter = () => {
    try {
      if (cookieStore && typeof cookieStore.getAll === "function") {
        return cookieStore.getAll();
      }
    } catch (e) {
      // ignore
    }
    return [];
  };

  const cookieSetter = (cookiesToSet: Array<{ name: string; value: string; options?: any }>) => {
    try {
      if (cookieStore && typeof cookieStore.set === "function") {
        cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
      }
    } catch (e) {
      // ignore
    }
  };

  return createServerClient(supabaseUrl ?? "", supabaseKey ?? "", {
    cookies: {
      getAll() {
        return cookieGetter();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
        cookieSetter(cookiesToSet);
      }
    }
  });
};
