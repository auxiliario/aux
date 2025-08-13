"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import ReactCrop, {
  Crop,
  PixelCrop,
  centerCrop,
  makeAspectCrop,
} from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Upload,
  Crop as CropIcon,
  Save,
  Image as ImageIcon,
  Trash2,
  Eye,
  Home,
} from "lucide-react";
import { createClient } from "../../supabase/client";
import { Tables } from "@/types/supabase";

interface PropertyImageUploaderProps {
  userId?: string;
  propertyId?: string;
  onImageSaved?: () => void;
}

const OUTPUT_FORMATS = ["jpeg", "png", "webp"];

export default function PropertyImageUploader({
  userId,
  propertyId,
  onImageSaved,
}: PropertyImageUploaderProps) {
  const [imageSrc, setImageSrc] = useState<string>("");
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [scale, setScale] = useState(1);
  const [rotate, setRotate] = useState(0);
  const [outputFormat, setOutputFormat] = useState("jpeg");
  const [quality, setQuality] = useState(0.9);
  const [isSaving, setIsSaving] = useState(false);
  const [originalFileName, setOriginalFileName] = useState("");
  const [savedImages, setSavedImages] = useState<Tables<"images">[]>([]);
  const [isLoadingImages, setIsLoadingImages] = useState(false);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  const imgRef = useRef<HTMLImageElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const supabase = createClient();

  // Fixed aspect ratio for property images (4:3)
  const PROPERTY_ASPECT_RATIO = 4 / 3;

  // Get current user
  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      setIsLoadingAuth(false);
    };
    getUser();
  }, []);

  // Fetch saved images
  const fetchSavedImages = async () => {
    if (!user?.id) return;

    setIsLoadingImages(true);
    try {
      let query = supabase.from("images").select("*").eq("user_id", user.id);

      // If propertyId is provided, filter by it, otherwise show all user images
      if (propertyId) {
        console.log(
          "[PropertyImageUploader] Fetching images for property:",
          propertyId,
        );
        query = query.eq("property_id", propertyId);
      } else {
        console.log(
          "[PropertyImageUploader] Fetching all user images (no property filter)",
        );
        // Show images that are not associated with any property (property_id is null)
        query = query.is("property_id", null);
      }

      const { data, error } = await query.order("created_at", {
        ascending: false,
      });

      if (error) {
        console.error("[PropertyImageUploader] Error fetching images:", error);
      } else {
        console.log(
          "[PropertyImageUploader] Fetched",
          (data || []).length,
          "images",
        );
        setSavedImages(data || []);
      }
    } catch (error) {
      console.error("Error fetching images:", error);
    } finally {
      setIsLoadingImages(false);
    }
  };

  // Delete image
  const deleteImage = async (imageId: string) => {
    try {
      const { error } = await supabase
        .from("images")
        .delete()
        .eq("id", imageId);

      if (error) {
        console.error("Error deleting image:", error);
        alert("Failed to delete image");
      } else {
        setSavedImages((prev) => prev.filter((img) => img.id !== imageId));
        alert("Image deleted successfully!");
      }
    } catch (error) {
      console.error("Error deleting image:", error);
      alert("Failed to delete image");
    }
  };

  // Load image into editor
  const loadImageIntoEditor = (image: Tables<"images">) => {
    setImageSrc(image.image_data);
    setOriginalFileName(image.original_filename);
    setOutputFormat(image.format);
    setCrop(undefined);
    setCompletedCrop(undefined);
  };

  // Load saved images when user is available
  useEffect(() => {
    if (user?.id) {
      fetchSavedImages();
    }
  }, [user?.id]);

  function onSelectFile(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setOriginalFileName(file.name);
      setCrop(undefined);
      const reader = new FileReader();
      reader.addEventListener("load", () =>
        setImageSrc(reader.result?.toString() || ""),
      );
      reader.readAsDataURL(file);
    }
  }

  function onImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const { width, height } = e.currentTarget;
    setCrop(
      centerCrop(
        makeAspectCrop(
          {
            unit: "%",
            width: 90,
          },
          PROPERTY_ASPECT_RATIO,
          width,
          height,
        ),
        width,
        height,
      ),
    );
  }

  const updatePreview = useCallback(
    (crop: PixelCrop) => {
      if (!imgRef.current || !previewCanvasRef.current || !crop) {
        return;
      }

      const image = imgRef.current;
      const canvas = previewCanvasRef.current;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        throw new Error("No 2d context");
      }

      const scaleX = image.naturalWidth / image.width;
      const scaleY = image.naturalHeight / image.height;
      const pixelRatio = window.devicePixelRatio;

      canvas.width = Math.floor(crop.width * scaleX * pixelRatio);
      canvas.height = Math.floor(crop.height * scaleY * pixelRatio);

      ctx.scale(pixelRatio, pixelRatio);
      ctx.imageSmoothingQuality = "high";

      const cropX = crop.x * scaleX;
      const cropY = crop.y * scaleY;

      const centerX = image.naturalWidth / 2;
      const centerY = image.naturalHeight / 2;

      ctx.save();

      ctx.translate(-cropX, -cropY);
      ctx.translate(centerX, centerY);
      ctx.rotate((rotate * Math.PI) / 180);
      ctx.scale(scale, scale);
      ctx.translate(-centerX, -centerY);
      ctx.drawImage(
        image,
        0,
        0,
        image.naturalWidth,
        image.naturalHeight,
        0,
        0,
        image.naturalWidth,
        image.naturalHeight,
      );

      ctx.restore();
    },
    [scale, rotate],
  );

  React.useEffect(() => {
    if (completedCrop) {
      updatePreview(completedCrop);
    }
  }, [completedCrop, updatePreview]);

  async function onSaveImageClick() {
    if (!previewCanvasRef.current || !user?.id) {
      alert("Please sign in to save images");
      return;
    }

    console.log(
      "[PropertyImageUploader] Saving image with propertyId:",
      propertyId,
    );
    console.log("[PropertyImageUploader] User ID:", user?.id);
    console.log(
      "[PropertyImageUploader] Note: Image will be saved",
      propertyId
        ? "with property association"
        : "without property association and can be linked later",
    );

    setIsSaving(true);

    try {
      previewCanvasRef.current.toBlob(
        async (blob) => {
          if (!blob) {
            throw new Error("Failed to create blob");
          }

          const reader = new FileReader();
          reader.onload = async () => {
            const base64Data = reader.result as string;

            const canvas = previewCanvasRef.current;
            const imageData = {
              user_id: user.id,
              original_filename: originalFileName,
              filename: `property_${Date.now()}_${originalFileName}`,
              file_size: blob.size,
              width: Math.floor((canvas?.width || 0) / window.devicePixelRatio),
              height: Math.floor(
                (canvas?.height || 0) / window.devicePixelRatio,
              ),
              format: outputFormat,
              image_data: base64Data,
              // Include property_id if provided to associate with specific property
              ...(propertyId && { property_id: propertyId }),
            };

            console.log(
              "[PropertyImageUploader] Attempting to save image with data:",
              {
                ...imageData,
                image_data: "[BASE64_DATA]",
              },
            );
            console.log(
              "[PropertyImageUploader] Property ID:",
              propertyId || "None (will be saved without property association)",
            );

            const { data, error } = await supabase
              .from("images")
              .insert(imageData);

            if (error) {
              console.error(
                "[PropertyImageUploader] Error saving image:",
                error,
              );
              console.error(
                "[PropertyImageUploader] Error details:",
                JSON.stringify(error, null, 2),
              );
              alert(
                `Failed to save image to database: ${error.message || "Unknown error"}`,
              );
            } else {
              console.log(
                "[PropertyImageUploader] Image saved successfully:",
                data,
              );

              // If propertyId is provided, also update the property with the image data
              if (propertyId && base64Data) {
                console.log(
                  "[PropertyImageUploader] Updating property with image data",
                );
                try {
                  const { error: updateError } = await supabase
                    .from("properties")
                    .update({ image_data: base64Data })
                    .eq("id", propertyId)
                    .eq("user_id", user.id);

                  if (updateError) {
                    console.error(
                      "[PropertyImageUploader] Error updating property:",
                      updateError,
                    );
                  } else {
                    console.log(
                      "[PropertyImageUploader] Property updated with image data",
                    );
                  }
                } catch (updateErr) {
                  console.error(
                    "[PropertyImageUploader] Error in property update:",
                    updateErr,
                  );
                }
              }

              // Show success message without alert
              console.log(
                "[PropertyImageUploader] Image saved and property updated successfully",
              );

              // Refresh the gallery
              fetchSavedImages();

              // Call the callback if provided (this will refresh the parent component)
              if (onImageSaved) {
                console.log(
                  "[PropertyImageUploader] Calling onImageSaved callback",
                );
                onImageSaved();
              }
            }
            setIsSaving(false);
          };
          reader.readAsDataURL(blob);
        },
        `image/${outputFormat}`,
        quality,
      );
    } catch (error) {
      console.error("Error saving image:", error);
      alert("Failed to save image");
      setIsSaving(false);
    }
  }

  return (
    <div className="w-full max-w-6xl mx-auto p-6 bg-white">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Home className="h-6 w-6" />
            Property Image Editor
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Upload Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Input
                id="property-file-input"
                type="file"
                accept="image/*"
                onChange={onSelectFile}
                className="flex-1"
              />
              <Button
                variant="outline"
                className="flex items-center gap-2"
                onClick={() =>
                  document.getElementById("property-file-input")?.click()
                }
              >
                <Upload className="h-4 w-4" />
                Upload Property Image
              </Button>
            </div>
          </div>

          {/* Controls Section */}
          {imageSrc && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Aspect Ratio</label>
                <div className="p-2 bg-muted rounded-md text-sm text-center font-medium">
                  4:3 (Property Standard)
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Output Format</label>
                <Select onValueChange={setOutputFormat} defaultValue="jpeg">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {OUTPUT_FORMATS.map((format) => (
                      <SelectItem key={format} value={format}>
                        {format.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Quality: {Math.round(quality * 100)}%
                </label>
                <Input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.1"
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                />
              </div>
            </div>
          )}

          {/* Image Crop Section */}
          {imageSrc && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">Original Image</h3>
                <div className="border rounded-lg overflow-hidden">
                  <ReactCrop
                    crop={crop}
                    onChange={(_, percentCrop) => setCrop(percentCrop)}
                    onComplete={(c) => setCompletedCrop(c)}
                    aspect={PROPERTY_ASPECT_RATIO}
                    minWidth={50}
                    minHeight={50}
                  >
                    <img
                      ref={imgRef}
                      alt="Crop me"
                      src={imageSrc}
                      style={{
                        transform: `scale(${scale}) rotate(${rotate}deg)`,
                      }}
                      onLoad={onImageLoad}
                      className="max-w-full h-auto"
                    />
                  </ReactCrop>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-semibold">Preview (4:3)</h3>
                <div className="border rounded-lg p-4 bg-gray-50 min-h-[200px] flex items-center justify-center">
                  {completedCrop ? (
                    <canvas
                      ref={previewCanvasRef}
                      className="max-w-full max-h-[400px] border rounded"
                    />
                  ) : (
                    <div className="text-gray-500 text-center">
                      <CropIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>Property image preview will appear here</p>
                      <p className="text-sm mt-1">Fixed 4:3 aspect ratio</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {completedCrop && (
            <div className="flex gap-4 justify-center">
              {!user && !isLoadingAuth && (
                <div className="text-center text-gray-500 mb-4">
                  <p>Please sign in to save property images</p>
                </div>
              )}

              <Button
                onClick={onSaveImageClick}
                disabled={isSaving || !user?.id || isLoadingAuth}
                className="flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {isSaving ? "Saving..." : "Save Property Image"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Saved Property Images Gallery */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Home className="h-6 w-6" />
            Property Images Gallery
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingImages ? (
            <div className="text-center py-8">
              <p className="text-gray-500">Loading property images...</p>
            </div>
          ) : savedImages.length === 0 ? (
            <div className="text-center py-8">
              <Home className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-gray-500">No property images yet</p>
              <p className="text-sm text-gray-400 mt-2">
                Upload and save images to see them here. Images can be
                associated with properties later.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {savedImages.map((image) => (
                <div
                  key={image.id}
                  className={`relative group border rounded-lg overflow-hidden cursor-pointer transition-all hover:shadow-lg ${
                    selectedImageId === image.id
                      ? "ring-2 ring-blue-500"
                      : "hover:border-gray-300"
                  }`}
                  onClick={() => setSelectedImageId(image.id)}
                >
                  <div className="aspect-[4/3] bg-gray-100 flex items-center justify-center">
                    <img
                      src={image.image_data}
                      alt={image.filename}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>

                  <div className="p-3">
                    <p
                      className="text-sm font-medium truncate"
                      title={image.filename}
                    >
                      {image.filename}
                    </p>
                    <div className="text-xs text-gray-500 mt-1">
                      <p>
                        {image.width} × {image.height}px
                      </p>
                      <p>{(image.file_size / 1024).toFixed(1)} KB</p>
                      <p className="uppercase">{image.format}</p>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(image.created_at).toLocaleDateString()}
                    </p>
                  </div>

                  {/* Action buttons */}
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                    <Button
                      size="sm"
                      variant="secondary"
                      className="h-8 w-8 p-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        loadImageIntoEditor(image);
                      }}
                      title="Load into editor"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="h-8 w-8 p-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (
                          confirm(
                            "Are you sure you want to delete this property image?",
                          )
                        ) {
                          deleteImage(image.id);
                        }
                      }}
                      title="Delete property image"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
