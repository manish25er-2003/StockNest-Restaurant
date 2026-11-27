import { FieldValue } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { z } from 'zod'
import { requireStaff, validationError } from '../lib/authorization.js'
import { db } from '../lib/firebase.js'

const optionSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().trim().min(1).max(80),
  pricePaise: z.number().int().nonnegative().max(10_000_000),
})

const menuItemSchema = z.object({
  id: z.string().min(1).max(120).optional(),
  categoryId: z.string().min(1).max(120),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(800).default(''),
  imageUrl: z.string().url().max(2048).optional().or(z.literal('')),
  pricePaise: z.number().int().nonnegative().max(10_000_000),
  available: z.boolean(),
  featured: z.boolean().default(false),
  popular: z.boolean().default(false),
  dietaryType: z.enum(['veg', 'nonveg']),
  preparationMinutes: z.number().int().min(0).max(240).optional(),
  variants: z.array(optionSchema).max(30).default([]),
  addons: z.array(optionSchema).max(50).default([]),
}).strict()

const categorySchema = z.object({
  id: z.string().min(1).max(120).optional(),
  name: z.string().trim().min(1).max(80),
  sortOrder: z.number().int().min(0).max(10_000).default(0),
  active: z.boolean().default(true),
}).strict()

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) validationError(result.error.issues[0]?.message ?? 'Invalid request.')
  return result.data
}

export const saveMenuCategory = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN'])
  const input = parse(categorySchema, request.data)
  const ref = input.id
    ? db.collection('menuCategories').doc(input.id)
    : db.collection('menuCategories').doc()
  const now = FieldValue.serverTimestamp()

  await db.runTransaction(async (transaction) => {
    const current = input.id ? await transaction.get(ref) : null
    if (input.id && (!current?.exists || current.data()?.restaurantId !== staff.restaurantId)) {
      throw new HttpsError('not-found', 'Category not found.')
    }

    transaction.set(
      ref,
      {
        restaurantId: staff.restaurantId,
        name: input.name,
        normalizedName: input.name.toLocaleLowerCase(),
        sortOrder: input.sortOrder,
        active: input.active,
        deletedAt: null,
        updatedAt: now,
        ...(current?.exists ? {} : { createdAt: now }),
      },
      { merge: true },
    )
  })

  return { id: ref.id }
})

export const deleteMenuCategory = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN'])
  const id = z.string().min(1).max(120).safeParse(request.data?.id)
  if (!id.success) validationError('A category ID is required.')

  const ref = db.collection('menuCategories').doc(id.data)
  const category = await ref.get()
  if (!category.exists || category.data()?.restaurantId !== staff.restaurantId) {
    throw new HttpsError('not-found', 'Category not found.')
  }

  const linkedItems = await db
    .collection('menuItems')
    .where('restaurantId', '==', staff.restaurantId)
    .where('categoryId', '==', id.data)
    .where('deletedAt', '==', null)
    .limit(1)
    .get()
  if (!linkedItems.empty) {
    throw new HttpsError('failed-precondition', 'Move or remove the category’s menu items before deleting it.')
  }

  await ref.update({
    active: false,
    deletedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })
  return { id: ref.id }
})

export const saveMenuItem = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN'])
  const input = parse(menuItemSchema, request.data)
  const ref = input.id
    ? db.collection('menuItems').doc(input.id)
    : db.collection('menuItems').doc()
  const categoryRef = db.collection('menuCategories').doc(input.categoryId)
  const now = FieldValue.serverTimestamp()

  await db.runTransaction(async (transaction) => {
    const category = await transaction.get(categoryRef)
    const current = input.id ? await transaction.get(ref) : null
    if (
      !category.exists ||
      category.data()?.restaurantId !== staff.restaurantId ||
      category.data()?.active !== true
    ) {
      throw new HttpsError('failed-precondition', 'Choose an active category in this restaurant.')
    }
    if (input.id && (!current?.exists || current.data()?.restaurantId !== staff.restaurantId)) {
      throw new HttpsError('not-found', 'Menu item not found.')
    }

    transaction.set(
      ref,
      {
        restaurantId: staff.restaurantId,
        categoryId: input.categoryId,
        name: input.name,
        description: input.description,
        imageUrl: input.imageUrl || null,
        pricePaise: input.pricePaise,
        available: input.available,
        featured: input.featured,
        popular: input.popular,
        dietaryType: input.dietaryType,
        preparationMinutes: input.preparationMinutes ?? null,
        variants: input.variants,
        addons: input.addons,
        deletedAt: null,
        updatedAt: now,
        ...(current?.exists ? {} : { createdAt: now }),
      },
      { merge: true },
    )
  })

  return { id: ref.id }
})

export const deleteMenuItem = onCall({ enforceAppCheck: true }, async (request) => {
  const staff = await requireStaff(request, ['ADMIN'])
  const id = z.string().min(1).max(120).safeParse(request.data?.id)
  if (!id.success) validationError('A menu item ID is required.')

  const ref = db.collection('menuItems').doc(id.data)
  const item = await ref.get()
  if (!item.exists || item.data()?.restaurantId !== staff.restaurantId) {
    throw new HttpsError('not-found', 'Menu item not found.')
  }

  await ref.update({
    available: false,
    deletedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })
  return { id: ref.id }
})
