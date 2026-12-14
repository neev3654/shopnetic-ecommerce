import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui";

export const metadata: Metadata = {
  title: "Profile",
};

export default function ProfilePage() {
  return (
    <Card>
      <CardContent className="space-y-2 p-6">
        <h1 className="text-xl font-bold text-[var(--ink)]">Profile</h1>
        <p className="text-sm text-[var(--ink-subtle)]">
          Account profile details will appear here.
        </p>
      </CardContent>
    </Card>
  );
}
