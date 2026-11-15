export const COLLECTIONS = {
  featured: { eyebrow: "Featured", title: "All Featured Schools" },
  recommended: { eyebrow: "Recommended", title: "Recommended Schools for You" },
  boards: { eyebrow: "Curriculum", title: "Schools by Curriculum & Board" },
  budget: {
    eyebrow: "Refine",
    title: "Schools by Budget, Gender & Category",
  },
  rankings: {
    eyebrow: "Rankings",
    title: "Transparent School Rankings",
  },
} as const;
export type CollectionKey = keyof typeof COLLECTIONS;
