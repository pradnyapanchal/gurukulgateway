export const COLLECTIONS = {
  featured: { eyebrow: "Featured", title: "All featured schools" },
  recommended: { eyebrow: "Recommended", title: "All recommended schools" },
  boards: { eyebrow: "Curriculum", title: "Schools by board" },
  budget: {
    eyebrow: "Refine",
    title: "Schools by budget, gender and category",
  },
} as const;
export type CollectionKey = keyof typeof COLLECTIONS;
