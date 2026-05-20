import { z } from 'zod';
import { IdSchema } from './common.js';

export const ListCategoriesShape = {} as const;
export const ListCategoriesSchema = z.object(ListCategoriesShape).strict();

export const GetCategoryShape = { id: IdSchema } as const;
export const GetCategorySchema = z.object(GetCategoryShape).strict();

export const CreateCategoryShape = {
  name: z.string().min(1),
  color: z.string().optional(),
  parent_id: IdSchema.optional(),
} as const;
export const CreateCategorySchema = z.object(CreateCategoryShape).strict();

export const UpdateCategoryShape = {
  id: IdSchema,
  name: z.string().min(1).optional(),
  color: z.string().optional(),
  parent_id: IdSchema.nullable().optional(),
} as const;
export const UpdateCategorySchema = z.object(UpdateCategoryShape).strict();

export const DeleteCategoryShape = {
  id: IdSchema,
  replacement_id: IdSchema.optional(),
} as const;
export const DeleteCategorySchema = z.object(DeleteCategoryShape).strict();
