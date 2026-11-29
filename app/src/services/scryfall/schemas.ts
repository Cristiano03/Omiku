// Only the Scryfall fields Omiku uses (https://scryfall.com/docs/api/cards). Unknown fields are ignored.
import { z } from "zod";

const images = z.object({ small: z.string(), normal: z.string(), large: z.string().optional(), art_crop: z.string().optional() });
const face = z.object({
  name: z.string(),
  mana_cost: z.string().optional(),
  type_line: z.string().optional(),
  oracle_text: z.string().optional(),
  power: z.string().optional(),
  toughness: z.string().optional(),
  artist: z.string().optional(),
  image_uris: images.optional(),
});

export const scryfallCard = z.object({
  id: z.string(),
  oracle_id: z.string().optional(),
  name: z.string(),
  lang: z.string(),
  layout: z.string(),
  image_uris: images.optional(),
  card_faces: z.array(face).optional(),
  mana_cost: z.string().optional(),
  cmc: z.number().optional(),
  type_line: z.string().optional(),
  oracle_text: z.string().optional(),
  power: z.string().optional(),
  toughness: z.string().optional(),
  colors: z.array(z.string()).optional(),
  color_identity: z.array(z.string()),
  legalities: z.record(z.string(), z.string()),
  set: z.string(),
  set_name: z.string(),
  collector_number: z.string(),
  rarity: z.string(),
  artist: z.string().optional(),
  finishes: z.array(z.string()),
  prices: z.object({ eur: z.string().nullable().optional(), eur_foil: z.string().nullable().optional() }),
  rulings_uri: z.string(),
});
export type ScryfallCard = z.infer<typeof scryfallCard>;

export const scryfallList = z.object({
  total_cards: z.number().optional(),
  has_more: z.boolean(),
  next_page: z.string().optional(),
  data: z.array(scryfallCard),
});

export const scryfallRulings = z.object({
  data: z.array(z.object({ source: z.string(), published_at: z.string(), comment: z.string() })),
});

export const scryfallCollection = z.object({ data: z.array(scryfallCard) });
