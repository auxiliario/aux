"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Edit,
  MapPin,
  DollarSign,
  Calendar,
  Upload,
  ImageIcon,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import PropertyImageUploader from "@/components/property-image-uploader";
import PropertyImageEditor from "@/components/property-image-editor";
import PropertyFormDialog from "@/components/property-form-dialog";
import { createClient } from "../../supabase/client";

type PropertyStatus = "interested" | "in_progress" | "owned" | "Stored";

interface Property {
  id: string;
  title: string;
  currency_type: "DOP" | "USD";
  listing_price: string;
  acquisition_price: string;
  plot_number: string;
  property_type: string;
  property_status: PropertyStatus;
  images: File[];
  image_urls: string[];
  dateAdded: string;
  image_data?: string;
}

interface PropertyCardProps {
  property: Property;
  isSelected?: boolean;
  onSelect?: (id: string) => void;
}

const getStatusDisplay = (status: PropertyStatus): string => {
  switch (status) {
    case "interested":
      return "interested";
    case "in_progress":
      return "in-progress";
    case "owned":
      return "owned";
    case "Stored":
      return "Stored";
    default:
      return status;
  }
};

const getStatusColor = (status: PropertyStatus): string => {
  switch (status) {
    case "interested":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "in_progress":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "owned":
      return "bg-green-100 text-green-800 border-green-200";
    case "Stored":
      return "bg-gray-100 text-gray-800 border-gray-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

const formatPrice = (price: string, currency: "DOP" | "USD"): string => {
  if (!price || price === "0") return "N/A";
  const numPrice = parseFloat(price);
  const symbol = currency === "USD" ? "$" : "RD$";
  return `${symbol}${numPrice.toLocaleString()}`;
};

// Custom hook to fetch property image
const usePropertyImage = (propertyId: string, userId?: string) => {
  const [imageData, setImageData] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    const fetchImage = async () => {
      if (!propertyId || !userId) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const { data, error: fetchError } = await supabase
          .from("properties")
          .select("image_data")
          .eq("id", propertyId)
          .eq("user_id", userId)
          .single();

        if (fetchError) {
          console.error("Error fetching property image:", fetchError);
          setError(fetchError.message);
        } else {
          setImageData(data?.image_data || null);
        }
      } catch (err) {
        console.error("Error in fetchImage:", err);
        setError("Failed to load image");
      } finally {
        setIsLoading(false);
      }
    };

    fetchImage();
  }, [propertyId, userId]);

  return { imageData, isLoading, error };
};

export default function PropertyCard({
  property,
  isSelected = false,
  onSelect,
}: PropertyCardProps) {
  const [showImageUploader, setShowImageUploader] = useState(false);
  const [showImageEditor, setShowImageEditor] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Get current user
  useEffect(() => {
    const getUser = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setCurrentUser(user);
    };
    getUser();
  }, []);

  // Use the custom hook to fetch image data
  const {
    imageData,
    isLoading: imageLoading,
    error: imageError,
  } = usePropertyImage(property.id, currentUser?.id);

  const handleCardClick = () => {
    if (onSelect) {
      onSelect(property.id);
    }
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowEditDialog(true);
  };

  const handleImageUploadClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowImageUploader(true);
  };

  const handleImageEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowImageEditor(true);
  };

  return (
    <Card
      className={cn(
        "bg-white cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-[1.02]",
        isSelected
          ? "ring-2 ring-emerald-500 shadow-lg"
          : "hover:ring-1 hover:ring-emerald-200",
      )}
      onClick={handleCardClick}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg font-semibold text-gray-900 truncate">
              {property.title}
            </CardTitle>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleEditClick}
            className="h-8 w-8 p-0 hover:bg-emerald-50"
            aria-label="Edit property"
          >
            <Edit className="h-4 w-4 text-gray-500" />
          </Button>
        </div>

        {/* Property Image Section */}
        <div className="mt-4 relative">
          {imageLoading ? (
            <div className="aspect-video bg-gray-100 rounded-md flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-2"></div>
                <p className="text-sm text-gray-500">Loading image...</p>
              </div>
            </div>
          ) : imageData ? (
            <div className="aspect-video bg-gray-100 rounded-md overflow-hidden relative group">
              <img
                src={imageData}
                alt={property.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  console.error(
                    "Failed to load image for property:",
                    property.id,
                  );
                  const target = e.target as HTMLImageElement;
                  target.style.display = "none";
                  // Show upload placeholder if image fails to load
                  const parent = target.parentElement;
                  if (parent) {
                    parent.innerHTML = `
                      <div class="aspect-video bg-gray-50 border-2 border-dashed border-gray-300 rounded-md flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors">
                        <div class="text-center">
                          <svg class="h-8 w-8 text-gray-400 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <p class="text-sm text-gray-500 font-medium">Image Load Failed</p>
                          <p class="text-xs text-gray-400 mt-1">Click to upload new image</p>
                        </div>
                      </div>
                    `;
                    parent.addEventListener("click", handleImageUploadClick);
                  }
                }}
              />
              {/* Image Action Buttons - Show on hover */}
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100">
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleImageUploadClick}
                    className="bg-white/90 hover:bg-white text-gray-700 shadow-md"
                  >
                    <Upload className="h-4 w-4 mr-1" />
                    Upload New
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleImageEditClick}
                    className="bg-white/90 hover:bg-white text-gray-700 shadow-md"
                  >
                    <Settings className="h-4 w-4 mr-1" />
                    Edit Image
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div
              className="aspect-video bg-gray-50 border-2 border-dashed border-gray-300 rounded-md flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors"
              onClick={handleImageUploadClick}
            >
              <div className="text-center">
                <ImageIcon className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-500 font-medium">
                  Upload Property Image
                </p>
                <p className="text-xs text-gray-400 mt-1">Click to add photo</p>
              </div>
            </div>
          )}
          {imageError && (
            <div className="absolute top-2 right-2 bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
              Error loading image
            </div>
          )}
        </div>

        {/* Status - Centered under image */}
        <div className="flex items-center justify-center gap-3 mt-3">
          <Badge
            variant="outline"
            className={cn("text-xs", getStatusColor(property.property_status))}
          >
            {getStatusDisplay(property.property_status)}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="space-y-3">
          {/* Property Type */}
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Badge
              variant="secondary"
              className="text-xs bg-gray-100 text-gray-700"
            >
              Type: {property.property_type}
            </Badge>
          </div>

          {/* Deslinde Number */}
          {property.plot_number && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <MapPin className="h-4 w-4" />
              <span>Deslinde #: {property.plot_number}</span>
            </div>
          )}

          {/* Pricing Information */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <DollarSign className="h-4 w-4 text-gray-500" />
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-gray-600">Listed:</span>
                  <span className="font-medium text-gray-900">
                    {formatPrice(
                      property.listing_price,
                      property.currency_type,
                    )}
                  </span>
                </div>
                {property.acquisition_price &&
                  property.acquisition_price !== "0" && (
                    <div className="flex items-center gap-2">
                      <span className="text-gray-600">Target:</span>
                      <span className="font-medium text-emerald-600">
                        {formatPrice(
                          property.acquisition_price,
                          property.currency_type,
                        )}
                      </span>
                    </div>
                  )}
              </div>
            </div>
          </div>

          {/* Date Added */}
          <div className="flex items-center gap-2 text-xs text-gray-500 pt-2 border-t">
            <Calendar className="h-3 w-3" />
            <span>
              Added {new Date(property.dateAdded).toLocaleDateString()}
            </span>
          </div>
        </div>
      </CardContent>

      {/* Image Uploader Dialog */}
      <Dialog open={showImageUploader} onOpenChange={setShowImageUploader}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Upload Images for {property.title}</DialogTitle>
          </DialogHeader>
          <PropertyImageUploader
            propertyId={property.id}
            onImageSaved={() => {
              // Close the dialog and trigger a refresh
              setShowImageUploader(false);
              // Force a page refresh to show the new image
              window.location.reload();
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Image Editor Dialog */}
      <Dialog open={showImageEditor} onOpenChange={setShowImageEditor}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Images for {property.title}</DialogTitle>
          </DialogHeader>
          <PropertyImageEditor
            propertyId={property.id}
            userId={currentUser?.id}
          />
        </DialogContent>
      </Dialog>

      {/* Property Edit Dialog */}
      {showEditDialog && (
        <PropertyFormDialog
          isEditing={true}
          initialData={{
            id: property.id,
            title: property.title,
            currency_type: property.currency_type,
            listing_price: property.listing_price,
            acquisition_price: property.acquisition_price,
            plot_number: property.plot_number,
            property_type: property.property_type,
            property_status: property.property_status,
          }}
          triggerText=""
          triggerClassName="hidden"
        />
      )}
    </Card>
  );
}
