"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus } from "lucide-react";
import NewPropertyForm from "@/components/new-property-form";

interface PropertyFormDialogProps {
  isEditing?: boolean;
  initialData?: any;
  triggerText?: string;
  triggerIcon?: React.ReactNode;
  triggerVariant?:
    | "default"
    | "outline"
    | "secondary"
    | "ghost"
    | "link"
    | "destructive";
  triggerClassName?: string;
}

export default function PropertyFormDialog({
  isEditing = false,
  initialData,
  triggerText,
  triggerIcon,
  triggerVariant = "default",
  triggerClassName = "",
}: PropertyFormDialogProps) {
  const [open, setOpen] = useState(false);

  const handleSuccess = () => {
    setOpen(false);
    // Refresh the page to show the new/updated property
    window.location.reload();
  };

  const handleDelete = () => {
    setOpen(false);
    // Refresh the page after deletion
    window.location.reload();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={triggerVariant} className={triggerClassName}>
          {triggerIcon}
          {triggerText}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Property" : "Add New Property"}
          </DialogTitle>
        </DialogHeader>
        <NewPropertyForm
          isEditing={isEditing}
          initialData={initialData}
          onSuccess={handleSuccess}
          onDelete={handleDelete}
        />
      </DialogContent>
    </Dialog>
  );
}
