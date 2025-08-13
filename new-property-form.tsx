"use client";

import React, { useState, useRef, useEffect } from "react";
import { createClient } from "../../supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormMessage, Message } from "@/components/form-message";
import { Upload, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import PropertyImageEditor from "@/components/property-image-editor";

// TypeScript interfaces
type PropertyType =
  | "Land"
  | "House"
  | "Apartment Building"
  | "Condo"
  | "Commercial"
  | "Industrial"
  | "Mixed-Use"
  | "Hotel/Resort";

type PropertyStatus = "interested" | "in_progress" | "owned" | "Stored";

interface PropertyFormData {
  id?: string;
  title: string;
  currency_type: "DOP" | "USD";
  listing_price: string;
  acquisition_price: string;
  plot_number: string;
  property_type: PropertyType;
  property_status: PropertyStatus;
}

interface NewPropertyFormProps {
  initialData?: PropertyFormData;
  onSuccess?: (propertyId: string, propertyData?: PropertyFormData) => void;
  onDelete?: (propertyId: string) => void;
  isEditing?: boolean;
}

const PROPERTY_TYPES: {
  value: PropertyType;
  label: string;
  description: string;
}[] = [
  { value: "Land", label: "Land", description: "Undeveloped land" },
  { value: "House", label: "House", description: "Single family home" },
  {
    value: "Apartment Building",
    label: "Apartment Building",
    description: "Multi-unit residential",
  },
  { value: "Condo", label: "Condo", description: "Condominium unit" },
  {
    value: "Commercial",
    label: "Commercial",
    description: "Business property",
  },
  {
    value: "Industrial",
    label: "Industrial",
    description: "Manufacturing/warehouse",
  },
  {
    value: "Mixed-Use",
    label: "Mixed-Use",
    description: "Combined residential/commercial",
  },
  {
    value: "Hotel/Resort",
    label: "Hotel/Resort",
    description: "Hospitality property",
  },
];

const PROPERTY_STATUSES: {
  value: PropertyStatus;
  label: string;
  description: string;
}[] = [
  {
    value: "interested",
    label: "Interested",
    description: "Initial interest stage",
  },
  {
    value: "in_progress",
    label: "In Progress",
    description: "Active due diligence",
  },
  { value: "owned", label: "Owned", description: "Purchase completed" },
  { value: "Stored", label: "Stored", description: "Archived/inactive" },
];

export default function NewPropertyForm({
  initialData,
  onSuccess,
  onDelete,
  isEditing = false,
}: NewPropertyFormProps = {}) {
  // Form state
  const [formData, setFormData] = useState<PropertyFormData>({
    title: initialData?.title || "",
    currency_type: initialData?.currency_type || "USD",
    listing_price: initialData?.listing_price || "",
    acquisition_price: initialData?.acquisition_price || "",
    plot_number: initialData?.plot_number || "",
    property_type: initialData?.property_type || "House",
    property_status: initialData?.property_status || "interested",
  });

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [retryCount, setRetryCount] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  // Authentication check
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();
        if (error) throw error;
        setUser(user);
        if (!user) {
          setMessage({ error: "Please sign in to create properties" });
        }
      } catch (error) {
        console.error("Auth check failed:", error);
        setMessage({ error: "Authentication failed. Please sign in again." });
      }
    };
    checkAuth();
  }, []);

  // Form handlers
  const handleInputChange = (field: keyof PropertyFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (message) setMessage(null); // Clear messages on input
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ error: "Image file must be smaller than 5MB" });
      return;
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setMessage({ error: "Please select a valid image file" });
      return;
    }

    setImageFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const validateForm = (): string | null => {
    if (!formData.title.trim()) {
      return "Property title is required";
    }
    if (formData.listing_price && isNaN(Number(formData.listing_price))) {
      return "Listing price must be a valid number";
    }
    if (
      formData.acquisition_price &&
      isNaN(Number(formData.acquisition_price))
    ) {
      return "Acquisition price must be a valid number";
    }
    if (formData.listing_price && Number(formData.listing_price) < 0) {
      return "Listing price cannot be negative";
    }
    if (formData.acquisition_price && Number(formData.acquisition_price) < 0) {
      return "Acquisition price cannot be negative";
    }
    return null;
  };

  const uploadImage = async (propertyId: string): Promise<string | null> => {
    if (!imageFile || !user) return null;

    try {
      const timestamp = Date.now();
      const randomId = Math.random().toString(36).substring(2, 15);
      const fileExtension = imageFile.name.split(".").pop();
      const fileName = `${user.id}/${propertyId}/${timestamp}_${randomId}.${fileExtension}`;

      const { data, error } = await supabase.storage
        .from("property-images")
        .upload(fileName, imageFile, {
          cacheControl: "3600",
          upsert: false,
        });

      if (error) throw error;
      return data.path;
    } catch (error) {
      console.error("Image upload failed:", error);
      throw new Error("Failed to upload image. Please try again.");
    }
  };

  const handleDelete = async () => {
    if (!user || !initialData?.id || !isEditing) {
      setMessage({ error: "Cannot delete property" });
      return;
    }

    if (
      !confirm(
        "Are you sure you want to delete this property? This action cannot be undone.",
      )
    ) {
      return;
    }

    setIsDeleting(true);
    setMessage(null);

    try {
      const { error } = await supabase
        .from("properties")
        .delete()
        .eq("id", initialData.id)
        .eq("user_id", user.id);

      if (error) throw error;

      setMessage({
        success: `Property "${formData.title}" deleted successfully!`,
      });

      // Call delete callback
      if (onDelete) {
        onDelete(initialData.id);
      }
    } catch (error: any) {
      console.error("Property deletion failed:", error);
      setMessage({ error: "Failed to delete property. Please try again." });
    } finally {
      setIsDeleting(false);
    }
  };

  const saveProperty = async (imagePath?: string | null): Promise<string> => {
    if (!user) throw new Error("User not authenticated");

    if (isEditing && initialData?.id) {
      // Update existing property
      const propertyData = {
        title: formData.title.trim(),
        currency_type: formData.currency_type,
        listing_price: formData.listing_price
          ? Number(formData.listing_price)
          : null,
        acquisition_price: formData.acquisition_price
          ? Number(formData.acquisition_price)
          : null,
        plot_number: formData.plot_number.trim() || null,
        property_type: formData.property_type,
        property_status: formData.property_status,
        image_path: imagePath,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("properties")
        .update(propertyData)
        .eq("id", initialData.id)
        .eq("user_id", user.id);

      if (error) throw error;
      return initialData.id;
    } else {
      // Create new property
      const propertyData = {
        title: formData.title.trim(),
        currency_type: formData.currency_type,
        listing_price: formData.listing_price
          ? Number(formData.listing_price)
          : null,
        acquisition_price: formData.acquisition_price
          ? Number(formData.acquisition_price)
          : null,
        plot_number: formData.plot_number.trim() || null,
        property_type: formData.property_type,
        property_status: formData.property_status,
        user_id: user.id,
        image_path: imagePath,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("properties")
        .insert([propertyData])
        .select("id")
        .single();

      if (error) throw error;
      return data.id;
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!user) {
      setMessage({ error: "Please sign in to create properties" });
      return;
    }

    const validationError = validateForm();
    if (validationError) {
      setMessage({ error: validationError });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      let propertyId: string;
      let imagePath: string | null = null;

      // First, create the property record
      propertyId = await saveProperty();

      // Then upload image if provided
      if (imageFile) {
        try {
          imagePath = await uploadImage(propertyId);

          // Update property with image path
          if (imagePath) {
            const { error: updateError } = await supabase
              .from("properties")
              .update({ image_path: imagePath })
              .eq("id", propertyId);

            if (updateError) {
              console.error(
                "Failed to update property with image path:",
                updateError,
              );
              // Don't fail the entire operation for image update failure
            }
          }
        } catch (imageError) {
          console.error("Image upload failed:", imageError);
          // Property was created successfully, just log the image error
          setMessage({
            success: `Property "${formData.title}" ${isEditing ? "updated" : "created"} successfully! (Image upload failed - you can add it later)`,
          });
        }
      }

      if (!message) {
        setMessage({
          success: `Property "${formData.title}" ${isEditing ? "updated" : "created"} successfully!`,
        });
      }

      // Reset form
      setFormData({
        title: "",
        currency_type: "USD",
        listing_price: "",
        acquisition_price: "",
        plot_number: "",
        property_type: "House",
        property_status: "interested",
      });
      setImageFile(null);
      setImagePreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setRetryCount(0);

      // Call success callback with property data (before form reset)
      const savedPropertyData = { ...formData };

      if (onSuccess) {
        onSuccess(propertyId, savedPropertyData);
      }
    } catch (error: any) {
      console.error("Property creation failed:", error);

      // Implement retry logic for network failures
      if (
        retryCount < 2 &&
        (error.message?.includes("network") ||
          error.message?.includes("timeout"))
      ) {
        setRetryCount((prev) => prev + 1);
        setMessage({
          error: `Network error. Retrying... (${retryCount + 1}/3)`,
        });
        setTimeout(() => handleSubmit(event), 2000);
        return;
      }

      // Specific error messages
      let errorMessage = `Failed to ${isEditing ? "update" : "create"} property. Please try again.`;
      if (error.message?.includes("duplicate")) {
        errorMessage = "A property with this title already exists.";
      } else if (error.message?.includes("permission")) {
        errorMessage = `You don't have permission to ${isEditing ? "update" : "create"} properties.`;
      } else if (error.message?.includes("network")) {
        errorMessage =
          "Network error. Please check your connection and try again.";
      } else if (error.message) {
        errorMessage = error.message;
      }

      setMessage({ error: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <CheckCircle className="h-4 w-4 text-primary" />
            </div>
            <div>
              <CardTitle className="text-2xl">
                {isEditing ? "Edit Property" : "New Property"}
              </CardTitle>
              <CardDescription>
                {isEditing
                  ? "Update your property information"
                  : "Add a new property to your due diligence portfolio"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Property Title */}
            <div className="space-y-2">
              <Label htmlFor="title" className="text-sm font-medium">
                Property Title *
              </Label>
              <Input
                id="title"
                type="text"
                value={formData.title}
                onChange={(e) => handleInputChange("title", e.target.value)}
                placeholder="e.g., Villa Paraiso - Santo Domingo"
                required
                className="w-full"
              />
            </div>

            {/* Currency and Prices Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="currency" className="text-sm font-medium">
                  Currency
                </Label>
                <Select
                  value={formData.currency_type}
                  onValueChange={(value: "DOP" | "USD") =>
                    handleInputChange("currency_type", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD ($)</SelectItem>
                    <SelectItem value="DOP">DOP (RD$)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="listing_price" className="text-sm font-medium">
                  Listing Price
                </Label>
                <Input
                  id="listing_price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.listing_price}
                  onChange={(e) =>
                    handleInputChange("listing_price", e.target.value)
                  }
                  placeholder="0.00"
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="acquisition_price"
                  className="text-sm font-medium"
                >
                  Acquisition Price
                </Label>
                <Input
                  id="acquisition_price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.acquisition_price}
                  onChange={(e) =>
                    handleInputChange("acquisition_price", e.target.value)
                  }
                  placeholder="0.00"
                  className="w-full"
                />
              </div>
            </div>

            {/* Plot Number */}
            <div className="space-y-2">
              <Label htmlFor="plot_number" className="text-sm font-medium">
                Deslinde Number
              </Label>
              <Input
                id="plot_number"
                type="text"
                value={formData.plot_number}
                onChange={(e) =>
                  handleInputChange("plot_number", e.target.value)
                }
                placeholder="e.g., Lot 15, Block A"
                className="w-full"
              />
            </div>

            {/* Property Type and Status Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="property_type" className="text-sm font-medium">
                  Property Type
                </Label>
                <Select
                  value={formData.property_type}
                  onValueChange={(value: PropertyType) =>
                    handleInputChange("property_type", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROPERTY_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="property_status"
                  className="text-sm font-medium"
                >
                  Status
                </Label>
                <Select
                  value={formData.property_status}
                  onValueChange={(value: PropertyStatus) =>
                    handleInputChange("property_status", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROPERTY_STATUSES.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Form Messages */}
            {message && (
              <div className="mt-4">
                <FormMessage message={message} />
              </div>
            )}

            {/* Submit Button */}
            <div className="flex gap-4 pt-4">
              <Button
                type="submit"
                disabled={isSubmitting || isDeleting || !user}
                className="flex-1"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isEditing
                      ? "Updating Property..."
                      : "Creating Property..."}
                  </>
                ) : (
                  "Save Property"
                )}
              </Button>
              {isEditing && initialData?.id && (
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isSubmitting || isDeleting || !user}
                  onClick={handleDelete}
                  className="px-6"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    "Delete Property"
                  )}
                </Button>
              )}
            </div>

            {/* Authentication Warning */}
            {!user && (
              <div className="flex items-center gap-2 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                <p className="text-sm text-yellow-800">
                  Please sign in to create properties
                </p>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
