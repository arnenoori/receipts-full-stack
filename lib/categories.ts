export const CATEGORIES = [
  'groceries',
  'clothing_and_accessories',
  'electronics',
  'home_and_garden',
  'health_and_beauty',
  'entertainment',
  'travel',
  'automotive',
  'services',
  'gifts_and_special_occasions',
  'education',
  'fitness_and_sports',
  'pets',
  'office_supplies',
  'financial_services',
  'other',
] as const

export type Category = (typeof CATEGORIES)[number]

/** `health_and_beauty` → "Health and beauty" */
export const categoryLabel = (category: Category) => {
  const words = category.replace(/_/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

type CamelCase<S extends string> = S extends `${infer A}_${infer B}`
  ? `${A}${Capitalize<CamelCase<B>>}`
  : S

/** `health_and_beauty` in purchases is `healthAndBeauty` on the budget. */
export const budgetColumn = <C extends Category>(category: C) =>
  category.replace(/_(\w)/g, (_, letter: string) =>
    letter.toUpperCase()
  ) as CamelCase<C>
