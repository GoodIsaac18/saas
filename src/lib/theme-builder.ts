export type ThemeBlockType = "hero" | "feature-grid" | "banner" | "product-grid";

export type ThemeBlock = {
  id: string;
  type: ThemeBlockType;
  settings: Record<string, string>;
};

export type ThemeFieldDefinition = {
  key: string;
  label: string;
  type: "text" | "textarea" | "select" | "boolean";
  options?: string[];
};

export type ThemeDocument = {
  version: number;
  globals: {
    palette: {
      primary: string;
      accent: string;
      surface: string;
      muted: string;
      background?: string;
      text?: string;
    };
    typography: {
      heading: string;
      body: string;
      baseSize?: number;
      lineHeight?: number;
    };
    radius: string;
    padding?: {
      blocks?: number;
    };
    spacing?: {
      gap?: number;
    };
    shadow?: {
      enabled?: boolean;
      blur?: number;
      color?: string;
      opacity?: number;
    };
    animation?: {
      duration?: number;
      timing?: string;
    };
    effects?: {
      backdropBlur?: number;
      brightness?: number;
      contrast?: number;
    };
    customCode?: {
      html?: string;
      css?: string;
      js?: string;
    };
  };
  blocks: ThemeBlock[];
};

export type BlockCatalogItem = {
  type: ThemeBlockType;
  variant?: string;
  label: string;
  description: string;
  category?: string;
};

// Expanded catalog with variants/subtipos
export const blockCatalog: BlockCatalogItem[] = [
  { type: "hero", variant: "centered", label: "Hero - Centrado", description: "Hero con texto centrado y CTA", category: "Encabezados" },
  { type: "hero", variant: "split", label: "Hero - Imagen a la derecha", description: "Hero con imagen a un lado", category: "Encabezados" },
  { type: "feature-grid", variant: "simple", label: "Grid de beneficios - Simple", description: "Lista de ventajas" , category: "Contenido"},
  { type: "feature-grid", variant: "icons", label: "Grid de beneficios - Iconos", description: "Ventajas con iconos", category: "Contenido" },
  { type: "banner", variant: "text", label: "Banner - Texto", description: "Banner simple de texto", category: "Promociones" },
  { type: "banner", variant: "image", label: "Banner - Imagen", description: "Banner con imagen de fondo", category: "Promociones" },
  { type: "product-grid", variant: "cards", label: "Cuadrícula - Cards", description: "Tile de productos tipo card", category: "Productos" },
  { type: "product-grid", variant: "compact", label: "Cuadrícula - Compacta", description: "Grid compacto para lista", category: "Productos" }
];

export const fontOptions = ["Inter", "Manrope", "DM Sans", "Space Grotesk", "Nunito Sans"];

export function getBlockFieldDefinitions(type: ThemeBlockType): ThemeFieldDefinition[] {
  if (type === "hero") {
    return [
      { key: "eyebrow", label: "Texto pequeño", type: "text" },
      { key: "title", label: "Título", type: "text" },
      { key: "description", label: "Descripción", type: "textarea" },
      { key: "ctaLabel", label: "CTA", type: "text" },
      { key: "backgroundImage", label: "Imagen de fondo (URL)", type: "text" },
      { key: "alignment", label: "Alineación", type: "select", options: ["left", "center", "right"] },
      { key: "overlayOpacity", label: "Opacidad overlay (0-1)", type: "text" }
    ];
  }

  if (type === "feature-grid") {
    return [
      { key: "title", label: "Título", type: "text" },
      { key: "item1", label: "Beneficio 1", type: "text" },
      { key: "item2", label: "Beneficio 2", type: "text" },
      { key: "item3", label: "Beneficio 3", type: "text" },
      { key: "item4", label: "Beneficio 4", type: "text" }
    ];
  }

  if (type === "banner") {
    return [
      { key: "title", label: "Título", type: "text" },
      { key: "description", label: "Descripción", type: "textarea" },
      { key: "ctaLabel", label: "CTA", type: "text" }
    ];
  }

  return [
    { key: "title", label: "Título", type: "text" },
    { key: "description", label: "Descripción", type: "textarea" },
    { key: "columns", label: "Columnas (escritorio)", type: "select", options: ["1", "2", "3", "4"] },
    { key: "showPrice", label: "Mostrar precio", type: "boolean" },
    { key: "showDescription", label: "Mostrar descripción", type: "boolean" },
    { key: "imageSize", label: "Tamaño imagen", type: "select", options: ["small", "medium", "large"] }
  ];
}

export function createDefaultThemeDocument(): ThemeDocument {
  return {
    version: 1,
    globals: {
      palette: {
        primary: "#0f172a",
        accent: "#0f766e",
        surface: "#ffffff",
        muted: "#f8fafc",
        background: "#ffffff",
        text: "#000000"
      },
      typography: {
        heading: "Inter",
        body: "Inter",
        baseSize: 16,
        lineHeight: 1.5
      },
      radius: "1.5rem",
      padding: {
        blocks: 20
      },
      spacing: {
        gap: 16
      },
      shadow: {
        enabled: false,
        blur: 8,
        color: "#000000",
        opacity: 20
      },
      animation: {
        duration: 300,
        timing: "ease-in-out"
      },
      effects: {
        backdropBlur: 0,
        brightness: 100,
        contrast: 100
      },
      customCode: {
        html: "",
        css: "",
        js: ""
      }
    },
    blocks: []
  };
}

export function createBlock(type: ThemeBlockType, variant?: string): ThemeBlock {
  const id = crypto.randomUUID();

  if (type === "hero") {
    return {
      id,
      type,
      settings: {
        eyebrow: "Nueva colección",
        title: variant === "split" ? "Título con imagen" : "Tu catálogo, con la estética exacta de tu marca",
        description: "Bloque principal para comunicar valor, promociones o categoría destacada.",
        ctaLabel: "Comprar ahora",
        backgroundImage: "",
        alignment: variant === "centered" ? "center" : "left",
        overlayOpacity: "0.3"
      }
    };
  }

  if (type === "feature-grid") {
    return {
      id,
      type,
      settings: {
        title: "Lo que te hace distinto",
        item1: "Entrega rápida",
        item2: "Pagos seguros",
        item3: "Soporte humano",
        item4: "Diseño sin código"
      }
    };
  }

  if (type === "banner") {
    return {
      id,
      type,
      settings: {
        title: variant === "image" ? "Oferta con imagen" : "Oferta limitada",
        description: "Resalta una promoción puntual o un anuncio importante.",
        ctaLabel: "Ver detalles"
      }
    };
  }

  return {
    id,
    type,
    settings: {
      title: "Productos destacados",
      description: "Cuadrícula pensada para mostrar el catálogo con rapidez y orden.",
      columns: "3",
      showPrice: "true",
      showDescription: "true",
      imageSize: "medium"
    }
  };
}

export function parseThemeDocument(rawValue: unknown): ThemeDocument {
  const fallback = createDefaultThemeDocument();

  if (!rawValue || typeof rawValue !== "object") {
    return fallback;
  }

  const value = rawValue as Partial<ThemeDocument>;

  return {
    version: typeof value.version === "number" ? value.version : fallback.version,
    globals: {
      palette: {
        primary: value.globals?.palette?.primary ?? fallback.globals.palette.primary,
        accent: value.globals?.palette?.accent ?? fallback.globals.palette.accent,
        surface: value.globals?.palette?.surface ?? fallback.globals.palette.surface,
        muted: value.globals?.palette?.muted ?? fallback.globals.palette.muted
      },
      typography: {
        heading: value.globals?.typography?.heading ?? fallback.globals.typography.heading,
        body: value.globals?.typography?.body ?? fallback.globals.typography.body
      },
      radius: value.globals?.radius ?? fallback.globals.radius
    },
    blocks: Array.isArray(value.blocks) ? (value.blocks as ThemeBlock[]) : fallback.blocks
  };
}

export type ThemePreset = {
  id: string;
  name: string;
  description?: string;
  theme: ThemeDocument;
};

export const presets: ThemePreset[] = [
  {
    id: "minimal",
    name: "Minimal",
    description: "Limpio y enfocado en productos",
    theme: {
      version: 1,
      globals: {
        palette: { primary: "#0f172a", accent: "#0f766e", surface: "#ffffff", muted: "#f8fafc" },
        typography: { heading: "Inter", body: "Inter" },
        radius: "1rem"
      },
      blocks: []
    }
  },
  {
    id: "dark",
    name: "Oscuro",
    description: "Contraste alto, ideal para marcas modernas",
    theme: {
      version: 1,
      globals: {
        palette: { primary: "#0b1220", accent: "#7c3aed", surface: "#0f172a", muted: "#071029" },
        typography: { heading: "Inter", body: "Inter" },
        radius: "1.5rem"
      },
      blocks: []
    }
  },
  {
    id: "vibrant",
    name: "Vibrante",
    description: "Colores vivos para marcas coloridas",
    theme: {
      version: 1,
      globals: {
        palette: { primary: "#ff6b6b", accent: "#ffd93d", surface: "#ffffff", muted: "#fff7ed" },
        typography: { heading: "Manrope", body: "Inter" },
        radius: "1.25rem"
      },
      blocks: []
    }
  }
];