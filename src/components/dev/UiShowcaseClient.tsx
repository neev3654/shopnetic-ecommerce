"use client";

import { useState } from "react";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  FormField,
  Input,
  Modal,
  Pagination,
  ProductCardSkeleton,
  Select,
  Skeleton,
  Spinner,
  StarRating,
  StatusBadge,
  Textarea,
  toast,
} from "@/components/ui";
import { ORDER_STATUSES } from "@/lib/order-status";

export function UiShowcaseClient() {
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [rating, setRating] = useState(4);
  const [page, setPage] = useState(2);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10">
      <div>
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Dev", href: "/dev/ui" },
            { label: "UI Primitives" },
          ]}
        />
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[var(--ink)]">
          Shopnetic UI Primitives
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Temporary component gallery demonstrating every accessible primitive and state.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Buttons & Spinners</CardTitle>
          <CardDescription>Variants, sizes, disabled, and loading states</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Button loading>Saving...</Button>
          <Button disabled>Disabled</Button>
          <Spinner size="sm" />
          <Spinner size="md" />
          <Spinner size="lg" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Form Inputs & Accessible Error Wiring</CardTitle>
          <CardDescription>Labels, aria-describedby hints, and role=&quot;alert&quot; validation messages</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <FormField label="Full Name" required hint="Enter your full delivery name">
            <Input placeholder="Aarav Sharma" />
          </FormField>

          <FormField label="Email Address" required error="Enter a valid email address">
            <Input type="email" defaultValue="bad-email" />
          </FormField>

          <FormField label="Category" required>
            <Select
              placeholder="Choose category"
              defaultValue="Electronics"
              options={[
                { value: "Electronics", label: "Electronics" },
                { value: "Fashion", label: "Fashion" },
                { value: "Footwear", label: "Footwear" },
              ]}
            />
          </FormField>

          <FormField label="Order Note" error="Reason must be at least 5 characters">
            <Textarea placeholder="Describe the issue..." defaultValue="Hi" />
          </FormField>
        </CardContent>
        <CardFooter>
          <Button
            variant="outline"
            onClick={() => toast.success("Toast notification works!")}
          >
            Trigger Success Toast
          </Button>
          <Button
            variant="danger"
            onClick={() => toast.error("Sample error notification")}
          >
            Trigger Error Toast
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Badges & Order Status Badges</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge>Default</Badge>
            <Badge variant="primary">Primary</Badge>
            <Badge variant="success">In Stock</Badge>
            <Badge variant="warning">Low Stock</Badge>
            <Badge variant="danger">Out of Stock</Badge>
            <Badge variant="outline">Outline</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {ORDER_STATUSES.map((status) => (
              <StatusBadge key={status} status={status} />
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Star Rating, Dialogs & Pagination</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="mb-1 text-xs font-medium text-[var(--ink-subtle)]">Display Mode</p>
              <StarRating value={4.5} showValue count={28} />
            </div>
            <div>
              <p className="mb-1 text-xs font-medium text-[var(--ink-subtle)]">
                Interactive Input ({rating}/5)
              </p>
              <StarRating value={rating} interactive onChange={setRating} size="lg" />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => setModalOpen(true)}>
              Open Modal Dialog
            </Button>
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              Open ConfirmDialog (Reason Required)
            </Button>
          </div>

          <Pagination page={page} totalPages={8} onPageChange={setPage} />
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-[var(--ink)]">Skeletons</h2>
          <Skeleton className="h-6 w-48" />
          <ProductCardSkeleton />
        </div>
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-[var(--ink)]">Empty State</h2>
          <EmptyState
            title="No orders found"
            description="Orders placed from your account will appear here once submitted."
            actionLabel="Browse Products"
            actionHref="/products"
          />
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sample Focus-Trapped Dialog"
        description="Press Escape or click outside to close."
      >
        <p className="text-sm text-[var(--ink-muted)]">
          Keyboard focus stays trapped inside this modal while open.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setModalOpen(false)}>
            Close
          </Button>
          <Button onClick={() => setModalOpen(false)}>Got it</Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={(reason) => {
          toast.success(`Confirmed with reason: ${reason}`);
          setConfirmOpen(false);
        }}
        title="Cancel Order"
        description="Please tell us why you want to cancel this order."
        confirmLabel="Cancel Order"
        requireReason
      />
    </div>
  );
}
