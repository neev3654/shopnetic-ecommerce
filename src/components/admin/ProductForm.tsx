"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type FieldErrors,
  type FieldPath,
  type UseFormRegister,
} from "react-hook-form";
import {
  AlertCircle,
  ImageOff,
  Layers,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import type { z } from "zod";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  Select,
  Textarea,
  toast,
} from "@/components/ui";
import type { ActionResult } from "@/lib/api-response";
import type {
  CategoryTreeNode,
  SerializedProduct,
} from "@/lib/services/product.service";
import {
  productSchema,
  type ProductInput,
} from "@/lib/validations/product";

type ProductFormValues = z.input<typeof productSchema>;

export interface ProductFormProps {
  mode: "create" | "edit";
  initialProduct?: SerializedProduct;
  categoriesTree: CategoryTreeNode[];
  submitAction: (input: ProductInput) => Promise<ActionResult<SerializedProduct>>;
}

function ImagePreviewThumb({ url, index }: { url: string; index: number }) {
  const trimmed = url.trim();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (!trimmed) {
    return (
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] text-[var(--ink-subtle)]">
        <ImageOff className="h-4 w-4" aria-hidden="true" />
      </div>
    );
  }

  let parsedOk = false;
  try {
    const parsed = new URL(trimmed);
    parsedOk = parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    parsedOk = trimmed.startsWith("/");
  }

  if (!parsedOk || failedUrl === trimmed) {
    return (
      <div
        title="Image URL preview failed to load"
        className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-[var(--radius-md)] border border-amber-300 bg-amber-50 px-1 text-center text-[10px] font-medium text-amber-800"
      >
        <ImageOff className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="mt-0.5 leading-tight">Invalid</span>
      </div>
    );
  }

  return (
    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]">
      <Image
        src={trimmed}
        alt={`Product image preview ${index + 1}`}
        fill
        unoptimized
        sizes="64px"
        className="object-cover"
        onError={() => setFailedUrl(trimmed)}
      />
    </div>
  );
}

interface VariantOptionsEditorProps {
  control: Control<ProductFormValues, unknown, ProductInput>;
  register: UseFormRegister<ProductFormValues>;
  errors: FieldErrors<ProductFormValues>;
  variantIndex: number;
  disabled: boolean;
}

function VariantOptionsEditor({
  control,
  register,
  errors,
  variantIndex,
  disabled,
}: VariantOptionsEditorProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: `variants.${variantIndex}.options`,
  });

  const variantErrors = errors.variants?.[variantIndex];

  return (
    <div className="space-y-3 border-t border-[var(--border)] pt-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-subtle)]">
          Variant Options
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() =>
            append({ value: "", price: undefined, stock: undefined })
          }
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Option
        </Button>
      </div>

      {variantErrors?.options?.message ? (
        <p role="alert" className="text-xs font-medium text-[var(--danger)]">
          {variantErrors.options.message}
        </p>
      ) : null}

      <div className="space-y-3">
        {fields.map((optionField, optionIndex) => {
          const optionErrors = variantErrors?.options?.[optionIndex];
          return (
            <div
              key={optionField.id}
              className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3 sm:grid-cols-12 sm:items-start"
            >
              <div className="sm:col-span-5">
                <FormField
                  label={`Option Value #${optionIndex + 1}`}
                  htmlFor={`variant-${variantIndex}-opt-${optionIndex}-value`}
                  required
                  error={optionErrors?.value?.message}
                >
                  <Input
                    id={`variant-${variantIndex}-opt-${optionIndex}-value`}
                    placeholder="e.g. Midnight Black / 128GB / M"
                    disabled={disabled}
                    {...register(
                      `variants.${variantIndex}.options.${optionIndex}.value`
                    )}
                  />
                </FormField>
              </div>

              <div className="sm:col-span-3">
                <FormField
                  label="Price Override (₹)"
                  htmlFor={`variant-${variantIndex}-opt-${optionIndex}-price`}
                  error={optionErrors?.price?.message}
                >
                  <Input
                    id={`variant-${variantIndex}-opt-${optionIndex}-price`}
                    type="number"
                    step="any"
                    min="0"
                    placeholder="Optional"
                    disabled={disabled}
                    {...register(
                      `variants.${variantIndex}.options.${optionIndex}.price`,
                      {
                        setValueAs: (val) =>
                          val === "" || val === null || val === undefined
                            ? undefined
                            : Number(val),
                      }
                    )}
                  />
                </FormField>
              </div>

              <div className="sm:col-span-3">
                <FormField
                  label="Stock Override"
                  htmlFor={`variant-${variantIndex}-opt-${optionIndex}-stock`}
                  error={optionErrors?.stock?.message}
                >
                  <Input
                    id={`variant-${variantIndex}-opt-${optionIndex}-stock`}
                    type="number"
                    step="1"
                    min="0"
                    placeholder="Optional"
                    disabled={disabled}
                    {...register(
                      `variants.${variantIndex}.options.${optionIndex}.stock`,
                      {
                        setValueAs: (val) =>
                          val === "" || val === null || val === undefined
                            ? undefined
                            : Number(val),
                      }
                    )}
                  />
                </FormField>
              </div>

              <div className="flex justify-end sm:col-span-1 sm:pt-7">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled || fields.length <= 1}
                  aria-label={`Remove option ${optionIndex + 1}`}
                  onClick={() => remove(optionIndex)}
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ProductForm({
  mode,
  initialProduct,
  categoriesTree,
  submitAction,
}: ProductFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [serverBanner, setServerBanner] = useState<string | null>(null);

  const existingCatNames = categoriesTree.map((node) => node.category);
  const initialCategory = initialProduct?.category ?? "";
  const initialSubCategory = initialProduct?.subCategory ?? "";

  const [customCategoryMode, setCustomCategoryMode] = useState<boolean>(() => {
    if (existingCatNames.length === 0) return true;
    if (!initialCategory) return false;
    return !existingCatNames.includes(initialCategory);
  });

  const [customSubCategoryMode, setCustomSubCategoryMode] = useState<boolean>(
    () => {
      if (existingCatNames.length === 0) return true;
      if (!initialCategory) return false;
      const node = categoriesTree.find((c) => c.category === initialCategory);
      if (!node || node.subCategories.length === 0) return true;
      if (!initialSubCategory) return false;
      return !node.subCategories.some((s) => s.name === initialSubCategory);
    }
  );

  const {
    control,
    register,
    handleSubmit,
    getValues,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues, unknown, ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: initialProduct
      ? {
          name: initialProduct.name,
          description: initialProduct.description,
          price: initialProduct.price,
          stock: initialProduct.stock,
          category: initialProduct.category,
          subCategory: initialProduct.subCategory,
          brand: initialProduct.brand,
          images:
            initialProduct.images.length > 0 ? initialProduct.images : [""],
          variants: initialProduct.variants ?? [],
          isActive: initialProduct.isActive,
        }
      : {
          name: "",
          description: "",
          price: 0,
          stock: 0,
          category: "",
          subCategory: "",
          brand: "",
          images: [""],
          variants: [],
          isActive: true,
        },
  });

  const {
    fields: variantFields,
    append: appendVariant,
    remove: removeVariant,
  } = useFieldArray({
    control,
    name: "variants",
  });

  const watchedImages = useWatch({ control, name: "images" }) ?? [""];
  const watchedCategory = useWatch({ control, name: "category" }) ?? "";
  const watchedSubCategory = useWatch({ control, name: "subCategory" }) ?? "";

  const matchingCategoryNode = categoriesTree.find(
    (node) => node.category === watchedCategory
  );
  const dependentSubCategories = matchingCategoryNode?.subCategories ?? [];

  const handleSelectCategory = (selectedValue: string) => {
    if (selectedValue === "__custom__") {
      setCustomCategoryMode(true);
      setCustomSubCategoryMode(true);
      setValue("category", "", { shouldDirty: true });
      setValue("subCategory", "", { shouldDirty: true });
      return;
    }

    setCustomCategoryMode(false);
    setValue("category", selectedValue, {
      shouldValidate: true,
      shouldDirty: true,
    });

    const node = categoriesTree.find((c) => c.category === selectedValue);
    const subNames = node?.subCategories.map((s) => s.name) ?? [];
    if (subNames.length === 0) {
      setCustomSubCategoryMode(true);
      setValue("subCategory", "", { shouldDirty: true });
    } else {
      setCustomSubCategoryMode(false);
      if (!subNames.includes(getValues("subCategory"))) {
        setValue("subCategory", "", { shouldDirty: true });
      }
    }
  };

  const handleSelectSubCategory = (selectedValue: string) => {
    if (selectedValue === "__custom__") {
      setCustomSubCategoryMode(true);
      setValue("subCategory", "", { shouldDirty: true });
      return;
    }
    setCustomSubCategoryMode(false);
    setValue("subCategory", selectedValue, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const handleAddImage = () => {
    const current = getValues("images");
    setValue("images", [...current, ""], { shouldDirty: true });
  };

  const handleRemoveImage = (index: number) => {
    const current = getValues("images");
    if (current.length <= 1) return;
    setValue(
      "images",
      current.filter((_, idx) => idx !== index),
      { shouldValidate: true, shouldDirty: true }
    );
  };

  const pending = submitting || isSubmitting;

  const onSubmit = async (values: ProductInput) => {
    if (pending) return;
    setSubmitting(true);
    setServerBanner(null);

    try {
      const result = await submitAction(values);

      if (!result.success) {
        if (result.fieldErrors) {
          for (const [path, messages] of Object.entries(result.fieldErrors)) {
            const firstMsg = messages?.[0];
            if (firstMsg) {
              setError(path as FieldPath<ProductFormValues>, {
                type: "server",
                message: firstMsg,
              });
            }
          }
        }

        const msg =
          result.message || "Please review the highlighted product fields.";
        setServerBanner(msg);
        toast.error(msg);
        return;
      }

      toast.success(
        result.message ||
          (mode === "create"
            ? "Product created successfully."
            : "Product updated successfully.")
      );
      router.push("/admin/products");
      router.refresh();
    } catch {
      const fallback = "Unable to save this product right now. Please try again.";
      setServerBanner(fallback);
      toast.error(fallback);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-6"
    >
      {serverBanner ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <span>{serverBanner}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Basic Details */}
          <Card>
            <CardHeader>
              <CardTitle>Product Information</CardTitle>
              <CardDescription>
                Core details displayed across search, category pages, and checkout snapshots.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                label="Product Name"
                htmlFor="product-name"
                required
                error={errors.name?.message}
              >
                <Input
                  id="product-name"
                  placeholder="e.g. Sony WH-1000XM5 Wireless Headphones"
                  disabled={pending}
                  {...register("name")}
                />
              </FormField>

              <FormField
                label="Description"
                htmlFor="product-description"
                required
                error={errors.description?.message}
              >
                <Textarea
                  id="product-description"
                  rows={5}
                  placeholder="Describe key specs, materials, warranty, and fit (min 10 characters)..."
                  disabled={pending}
                  {...register("description")}
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField
                  label="Price (INR)"
                  htmlFor="product-price"
                  required
                  error={errors.price?.message}
                >
                  <Input
                    id="product-price"
                    type="number"
                    step="any"
                    min="1"
                    disabled={pending}
                    {...register("price", {
                      setValueAs: (val) =>
                        val === "" || val === null || val === undefined
                          ? NaN
                          : Number(val),
                    })}
                  />
                </FormField>

                <FormField
                  label="Base Stock"
                  htmlFor="product-stock"
                  required
                  error={errors.stock?.message}
                >
                  <Input
                    id="product-stock"
                    type="number"
                    step="1"
                    min="0"
                    disabled={pending}
                    {...register("stock", {
                      setValueAs: (val) =>
                        val === "" || val === null || val === undefined
                          ? NaN
                          : Number(val),
                    })}
                  />
                </FormField>

                <FormField
                  label="Brand"
                  htmlFor="product-brand"
                  required
                  error={errors.brand?.message}
                >
                  <Input
                    id="product-brand"
                    placeholder="e.g. Sony"
                    disabled={pending}
                    {...register("brand")}
                  />
                </FormField>
              </div>
            </CardContent>
          </Card>

          {/* Product Images */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Product Images</CardTitle>
                <CardDescription>
                  Add one or more image URLs. For optimized Next/Image storefront delivery use{" "}
                  <code className="text-xs">images.unsplash.com</code>,{" "}
                  <code className="text-xs">res.cloudinary.com</code>, or{" "}
                  <code className="text-xs">lh3.googleusercontent.com</code>.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={handleAddImage}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Image
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {typeof errors.images?.message === "string" ? (
                <p
                  role="alert"
                  className="text-xs font-medium text-[var(--danger)]"
                >
                  {errors.images.message}
                </p>
              ) : null}

              <div className="space-y-3">
                {watchedImages.map((imageUrl, idx) => {
                  const rowError = errors.images?.[idx]?.message;
                  return (
                    <div
                      key={idx}
                      className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--border)] p-3"
                    >
                      <ImagePreviewThumb url={imageUrl ?? ""} index={idx} />

                      <div className="min-w-0 flex-1">
                        <FormField
                          label={`Image URL #${idx + 1}${idx === 0 ? " (Primary)" : ""}`}
                          htmlFor={`product-image-${idx}`}
                          required={idx === 0}
                          error={rowError}
                        >
                          <Input
                            id={`product-image-${idx}`}
                            type="url"
                            placeholder="https://images.unsplash.com/photo-..."
                            disabled={pending}
                            {...register(`images.${idx}`)}
                          />
                        </FormField>
                      </div>

                      <div className="pt-7">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isSubmitting || watchedImages.length <= 1}
                          aria-label={`Remove image ${idx + 1}`}
                          onClick={() => handleRemoveImage(idx)}
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Variants */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-cyan-700" aria-hidden="true" />
                  Variants (Optional)
                </CardTitle>
                <CardDescription>
                  Define option groups (e.g. Color, Storage, Size) with optional per-option price and stock overrides.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() =>
                  appendVariant({
                    name: "",
                    options: [{ value: "", price: undefined, stock: undefined }],
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Variant Group
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {variantFields.length === 0 ? (
                <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] px-4 py-6 text-center text-sm text-[var(--ink-subtle)]">
                  No variants configured. Customers will order using the base price and stock.
                </p>
              ) : (
                variantFields.map((variantField, variantIndex) => (
                  <div
                    key={variantField.id}
                    className="space-y-4 rounded-[var(--radius-md)] border border-[var(--border)] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <FormField
                          label={`Variant Group Name #${variantIndex + 1}`}
                          htmlFor={`variant-name-${variantIndex}`}
                          required
                          error={errors.variants?.[variantIndex]?.name?.message}
                        >
                          <Input
                            id={`variant-name-${variantIndex}`}
                            placeholder="e.g. Color, Storage, Size"
                            disabled={pending}
                            {...register(`variants.${variantIndex}.name`)}
                          />
                        </FormField>
                      </div>

                      <div className="pt-7">
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          disabled={pending}
                          onClick={() => removeVariant(variantIndex)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove Group
                        </Button>
                      </div>
                    </div>

                    <VariantOptionsEditor
                      control={control}
                      register={register}
                      errors={errors}
                      variantIndex={variantIndex}
                      disabled={pending}
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar: Taxonomy & Visibility */}
        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Category & Visibility</CardTitle>
              <CardDescription>
                Choose existing storefront categories or enter a new category/subcategory.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Category */}
              <div className="space-y-2">
                {customCategoryMode ? (
                  <div className="space-y-1.5">
                    <FormField
                      label="Category (Custom)"
                      htmlFor="product-category-input"
                      required
                      error={errors.category?.message}
                    >
                      <Input
                        id="product-category-input"
                        placeholder="e.g. Electronics"
                        disabled={pending}
                        {...register("category")}
                      />
                    </FormField>
                    {existingCatNames.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomCategoryMode(false);
                          setValue("category", "", { shouldDirty: true });
                          setValue("subCategory", "", { shouldDirty: true });
                        }}
                        className="text-xs font-medium text-cyan-700 hover:underline cursor-pointer"
                      >
                        Choose from existing categories
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <FormField
                    label="Category"
                    htmlFor="product-category-select"
                    required
                    error={errors.category?.message}
                  >
                    <Select
                      id="product-category-select"
                      value={watchedCategory}
                      disabled={pending}
                      onChange={(event) =>
                        handleSelectCategory(event.target.value)
                      }
                      placeholder="Select a category..."
                      options={[
                        ...existingCatNames.map((cat) => ({
                          value: cat,
                          label: cat,
                        })),
                        {
                          value: "__custom__",
                          label: "+ Add new category...",
                        },
                      ]}
                    />
                  </FormField>
                )}
              </div>

              {/* Subcategory */}
              <div className="space-y-2">
                {customSubCategoryMode || dependentSubCategories.length === 0 ? (
                  <div className="space-y-1.5">
                    <FormField
                      label="Subcategory"
                      htmlFor="product-subcategory-input"
                      required
                      error={errors.subCategory?.message}
                    >
                      <Input
                        id="product-subcategory-input"
                        placeholder="e.g. Audio, Smartphones, Running"
                        disabled={pending}
                        {...register("subCategory")}
                      />
                    </FormField>
                    {dependentSubCategories.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomSubCategoryMode(false);
                          setValue("subCategory", "", { shouldDirty: true });
                        }}
                        className="text-xs font-medium text-cyan-700 hover:underline cursor-pointer"
                      >
                        Choose existing subcategory for {watchedCategory}
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <FormField
                    label="Subcategory"
                    htmlFor="product-subcategory-select"
                    required
                    error={errors.subCategory?.message}
                  >
                    <Select
                      id="product-subcategory-select"
                      value={watchedSubCategory}
                      disabled={pending}
                      onChange={(event) =>
                        handleSelectSubCategory(event.target.value)
                      }
                      placeholder="Select a subcategory..."
                      options={[
                        ...dependentSubCategories.map((sub) => ({
                          value: sub.name,
                          label: sub.name,
                        })),
                        {
                          value: "__custom__",
                          label: "+ Add new subcategory...",
                        },
                      ]}
                    />
                  </FormField>
                )}
              </div>

              {/* Active Status */}
              <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
                <label
                  htmlFor="product-is-active"
                  className="flex cursor-pointer items-start gap-3"
                >
                  <input
                    id="product-is-active"
                    type="checkbox"
                    disabled={pending}
                    className="mt-1 h-4 w-4 rounded border-[var(--border-strong)] text-cyan-600 focus:ring-cyan-600"
                    {...register("isActive")}
                  />
                  <span>
                    <span className="block text-sm font-medium text-[var(--ink)]">
                      Active on Storefront
                    </span>
                    <span className="mt-0.5 block text-xs text-[var(--ink-subtle)]">
                      Uncheck to hide this product from storefront listings, search, and categories while preserving order snapshots.
                    </span>
                  </span>
                </label>
              </div>

              <div className="flex flex-col gap-2.5 border-t border-[var(--border)] pt-4">
                <Button
                  type="submit"
                  variant="primary"
                  loading={pending}
                  className="w-full"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {mode === "create" ? "Create Product" : "Save Changes"}
                </Button>
                <Link
                  href="/admin/products"
                  className="inline-flex h-10 w-full items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
                >
                  Cancel
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
