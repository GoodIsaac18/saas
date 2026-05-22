import { ThemeDocument } from "./theme-builder";

export type TemplateItem = {
  id: string;
  name: string;
  description?: string;
  category?: string;
  thumbnail_url?: string;
  is_public?: boolean;
  theme: ThemeDocument;
};

export const templates: TemplateItem[] = [
  {
    id: "store-startup",
    name: "Startup Store",
    description: "Hero grande, banner, grid de productos",
    category: "E-commerce",
    thumbnail_url: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1200&q=80&auto=format&fit=crop",
    is_public: true,
    theme: {
      version: 1,
      globals: {
        palette: { primary: "#0f172a", accent: "#06b6d4", surface: "#ffffff", muted: "#f8fafc" },
        typography: { heading: "Inter", body: "Inter" },
        radius: "1.5rem"
      },
      blocks: [
        {
          id: "hero-1",
          type: "hero",
          settings: {
            eyebrow: "Nueva colección",
            title: "Lleva tu tienda al siguiente nivel",
            description: "Plantilla pensada para convertir visitantes en clientes.",
            ctaLabel: "Comprar ahora",
            backgroundImage: "",
            alignment: "center",
            overlayOpacity: "0.35"
          }
        },
        {
          id: "banner-1",
          type: "banner",
          settings: { title: "Envíos gratis", description: "En compras superiores a $50", ctaLabel: "Ver condiciones" }
        },
        {
          id: "products-1",
          type: "product-grid",
          settings: { title: "Productos destacados", description: "Seleccionados por ti", columns: "3", showPrice: "true", showDescription: "false", imageSize: "medium" }
        }
      ]
    }
  },
  {
    id: "catalog-boutique",
    name: "Boutique",
    description: "Diseño limpio para marcas de moda",
    category: "Retail",
    thumbnail_url: "https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=1200&q=80&auto=format&fit=crop",
    is_public: true,
    theme: {
      version: 1,
      globals: {
        palette: { primary: "#111827", accent: "#ef4444", surface: "#ffffff", muted: "#fff7f6" },
        typography: { heading: "Manrope", body: "Inter" },
        radius: "1rem"
      },
      blocks: [
        {
          id: "hero-2",
          type: "hero",
          settings: {
            eyebrow: "Edición limitada",
            title: "Colección primavera",
            description: "Prendas seleccionadas con atención al detalle.",
            ctaLabel: "Explorar colección",
            backgroundImage: "",
            alignment: "left",
            overlayOpacity: "0.25"
          }
        },
        {
          id: "feature-1",
          type: "feature-grid",
          settings: { title: "Por qué elegirnos", item1: "Artesanía", item2: "Materiales premium", item3: "Envío rápido", item4: "Atención personalizada" }
        },
        {
          id: "products-2",
          type: "product-grid",
          settings: { title: "Lo más vendido", description: "Favoritos de clientes", columns: "4", showPrice: "true", showDescription: "true", imageSize: "large" }
        }
      ]
    }
  }
];
