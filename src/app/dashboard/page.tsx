"use client";

import DashboardNavbar from "@/components/dashboard-navbar";
import {
  InfoIcon,
  Home,
  Building,
  Users,
  FileText,
  DollarSign,
  StickyNote,
  Plus,
  Search,
  Filter,
  Calendar,
  CheckCircle,
  AlertCircle,
  Clock,
  Upload,
  ImageIcon,
  Settings,
  Edit,
  MapPin,
} from "lucide-react";
import { redirect } from "next/navigation";
import { SubscriptionCheck } from "@/components/subscription-check";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import PropertySelector from "@/components/property-selector";
import PropertyFormDialog from "@/components/property-form-dialog";
import PropertyImageUploader from "@/components/property-image-uploader";
import PropertyImageEditor from "@/components/property-image-editor";
import AddContactForm from "@/components/add-contact-form";
import ContactsTable from "@/components/contacts-table";
import { cn } from "@/lib/utils";
import React from "react";
import { createClient as createBrowserClient } from "../../../supabase/client";

// Client component for property grid with image functionality
function PropertyGrid({ properties }: { properties: any[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {properties.map((property) => (
        <PropertyCardWithImages key={property.id} property={property} />
      ))}
    </div>
  );
}

// Client component for individual property card with image functionality
function PropertyCardWithImages({ property }: { property: any }) {
  const [showImageUploader, setShowImageUploader] = React.useState(false);
  const [showImageEditor, setShowImageEditor] = React.useState(false);
  const [showEditDialog, setShowEditDialog] = React.useState(false);
  const [currentUser, setCurrentUser] = React.useState<any>(null);
  const [imageData, setImageData] = React.useState<string | null>(
    property.image_data || null,
  );
  const [isLoadingImage, setIsLoadingImage] = React.useState(false);
  const [imageError, setImageError] = React.useState<string | null>(null);

  const supabase = createBrowserClient();

  // Get current user
  React.useEffect(() => {
    const getUser = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        setCurrentUser(user);
        console.log("[PropertyCard] Current user:", user?.id);
      } catch (error) {
        console.error("[PropertyCard] Error getting user:", error);
      }
    };
    getUser();
  }, []);

  // Fetch property image
  const fetchPropertyImage = React.useCallback(async () => {
    if (!property.id || !currentUser?.id) {
      console.log(
        "[PropertyCard] Missing property ID or user ID for image fetch",
      );
      return;
    }

    setIsLoadingImage(true);
    setImageError(null);
    console.log("[PropertyCard] Fetching image for property:", property.id);

    try {
      const { data, error } = await supabase
        .from("properties")
        .select("image_data")
        .eq("id", property.id)
        .eq("user_id", currentUser.id)
        .single();

      if (error) {
        console.error("[PropertyCard] Error fetching property image:", error);
        setImageError(error.message);
      } else {
        console.log(
          "[PropertyCard] Image data fetched:",
          data?.image_data ? "Found" : "Not found",
        );
        setImageData(data?.image_data || null);
      }
    } catch (err) {
      console.error("[PropertyCard] Error in fetchPropertyImage:", err);
      setImageError("Failed to load image");
    } finally {
      setIsLoadingImage(false);
    }
  }, [property.id, currentUser?.id]);

  // Fetch image when user is available
  React.useEffect(() => {
    if (currentUser?.id) {
      fetchPropertyImage();
    }
  }, [currentUser?.id, fetchPropertyImage]);

  const handleImageUploadClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    console.log(
      "[PropertyCard] Opening image uploader for property:",
      property.id,
    );
    setShowImageUploader(true);
  };

  const handleImageEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    console.log(
      "[PropertyCard] Opening image editor for property:",
      property.id,
    );
    setShowImageEditor(true);
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    console.log(
      "[PropertyCard] Opening property editor for property:",
      property.id,
    );
    setShowEditDialog(true);
  };

  const handleImageSaved = () => {
    console.log("[PropertyCard] Image saved, refreshing image data");
    setShowImageUploader(false);
    // Refresh the image data without page reload
    fetchPropertyImage();
  };

  const formatPrice = (
    price: string | number,
    currency: "DOP" | "USD",
  ): string => {
    if (!price || price === "0" || price === 0) return "N/A";
    const numPrice = typeof price === "string" ? parseFloat(price) : price;
    const symbol = currency === "USD" ? "$" : "RD$";
    return `${symbol}${numPrice.toLocaleString()}`;
  };

  const getStatusColor = (status: string): string => {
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

  return (
    <>
      <Card
        className={cn(
          "bg-white cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-[1.02]",
          "hover:ring-1 hover:ring-emerald-200",
        )}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <CardTitle className="text-lg font-semibold text-gray-900 truncate">
                {property.title}
              </CardTitle>
            </div>
            <Badge
              variant="outline"
              className={cn(
                "text-xs",
                getStatusColor(property.property_status),
              )}
            >
              {property.property_status === "in_progress"
                ? "in-progress"
                : property.property_status}
            </Badge>
          </div>

          {/* Property Image Section */}
          <div className="mt-4 relative">
            {isLoadingImage ? (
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
                      "[PropertyCard] Failed to load image for property:",
                      property.id,
                    );
                    setImageError("Failed to load image");
                    const target = e.target as HTMLImageElement;
                    target.style.display = "none";
                    // Show upload placeholder if image fails to load
                    const parent = target.parentElement;
                    if (parent) {
                      parent.innerHTML = `
                        <div class="aspect-video bg-gray-50 border-2 border-dashed border-gray-300 rounded-md flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors">
                          <div class="text-center">
                            <svg class="h-8 w-8 text-gray-400 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 002 2z" />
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
                  <p className="text-xs text-gray-400 mt-1">
                    Click to add photo
                  </p>
                </div>
              </div>
            )}
            {imageError && (
              <div className="absolute top-2 right-2 bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
                Error loading image
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          <div className="space-y-3">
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

            {/* Property Type */}
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Badge
                variant="secondary"
                className="text-xs bg-gray-100 text-gray-700"
              >
                Type: {property.property_type}
              </Badge>
            </div>

            {/* Date Added */}
            <div className="flex items-center gap-2 text-xs text-gray-500 pt-2 border-t">
              <Calendar className="h-3 w-3" />
              <span>
                Added {new Date(property.dateAdded).toLocaleDateString()}
              </span>
            </div>

            {/* Edit Button at Bottom */}
            <div className="pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleEditClick}
                className="w-full hover:bg-emerald-50 text-gray-600 hover:text-emerald-600"
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit Property
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Image Uploader Dialog */}
      <Dialog open={showImageUploader} onOpenChange={setShowImageUploader}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Upload Images for {property.title}</DialogTitle>
            <DialogDescription>
              Upload and manage property images for better visualization.
            </DialogDescription>
          </DialogHeader>
          <PropertyImageUploader
            propertyId={property.id}
            onImageSaved={handleImageSaved}
          />
        </DialogContent>
      </Dialog>

      {/* Image Editor Dialog */}
      <Dialog open={showImageEditor} onOpenChange={setShowImageEditor}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Images for {property.title}</DialogTitle>
            <DialogDescription>
              Edit and enhance your property images with built-in tools.
            </DialogDescription>
          </DialogHeader>
          <PropertyImageEditor
            propertyId={property.id}
            userId={currentUser?.id}
          />
        </DialogContent>
      </Dialog>

      {/* Property Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Property</DialogTitle>
            <DialogDescription>
              Update property information and settings.
            </DialogDescription>
          </DialogHeader>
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
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function Dashboard() {
  const [user, setUser] = React.useState<any>(null);
  const [properties, setProperties] = React.useState<any[]>([]);
  const [contacts, setContacts] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [selectedStatusFilter, setSelectedStatusFilter] =
    React.useState<string>("in_progress");
  const supabase = createBrowserClient();

  const fetchData = async (userId: string) => {
    try {
      // Fetch user's properties
      const { data: properties = [], error: propertiesError } = await supabase
        .from("properties")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (propertiesError) {
        console.error("Error fetching properties:", propertiesError);
      } else {
        setProperties(properties);
      }

      // Fetch user's contacts
      const { data: contacts = [], error: contactsError } = await supabase
        .from("contacts")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (contactsError) {
        console.error("Error fetching contacts:", contactsError);
      } else {
        setContacts(contacts);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  React.useEffect(() => {
    const getUser = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          redirect("/sign-in");
          return;
        }

        setUser(user);
        await fetchData(user.id);
      } catch (error) {
        console.error("Error getting user:", error);
      } finally {
        setIsLoading(false);
      }
    };

    getUser();
  }, []);

  const handleDataRefresh = () => {
    if (user) {
      fetchData(user.id);
    }
  };

  if (isLoading) {
    return (
      <div className="w-full bg-gray-50 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Filter properties based on selected status
  const filteredProperties = properties.filter((property) => {
    if (selectedStatusFilter === "all") return true;
    return property.property_status === selectedStatusFilter;
  });

  // Transform properties data to match component interface
  const transformedProperties = filteredProperties.map((property) => ({
    id: property.id,
    title: property.title,
    currency_type: property.currency_type,
    listing_price: property.listing_price?.toString() || "0",
    acquisition_price: property.acquisition_price?.toString() || "0",
    plot_number: property.plot_number || "",
    property_type: property.property_type,
    property_status: property.property_status,
    images: [],
    image_urls: [],
    dateAdded: property.created_at,
    image_data: property.image_data,
  }));

  // Calculate property statistics
  const totalProperties = properties.length;
  const interestedCount = properties.filter(
    (p) => p.property_status === "interested",
  ).length;
  const inProgressCount = properties.filter(
    (p) => p.property_status === "in_progress",
  ).length;
  const ownedCount = properties.filter(
    (p) => p.property_status === "owned",
  ).length;
  const storedCount = properties.filter(
    (p) => p.property_status === "Stored",
  ).length;

  // Calculate total investment
  const totalInvestment = properties.reduce((sum, property) => {
    const price = property.acquisition_price || property.listing_price || 0;
    return sum + Number(price);
  }, 0);

  // Calculate completion rate (mock data for now)
  const completedTasks = 12;
  const totalTasks = 18;
  const completionRate = Math.round((completedTasks / totalTasks) * 100);

  return (
    <SubscriptionCheck>
      <DashboardNavbar />
      <main className="w-full bg-gray-50 min-h-screen">
        <div className="container mx-auto px-4 py-8">
          {/* Header Section */}
          <header className="mb-8">
            <h1 className="text-3xl font-bold mb-2">
              Real Estate Due Diligence Dashboard
            </h1>
            <p className="text-muted-foreground">
              Track your Dominican Republic property due diligence process
            </p>
          </header>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="overview" className="flex items-center gap-2">
                <Home className="h-4 w-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger
                value="properties"
                className="flex items-center gap-2"
              >
                <Building className="h-4 w-4" />
                Properties
              </TabsTrigger>
              <TabsTrigger value="contacts" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Contacts
              </TabsTrigger>
              <TabsTrigger
                value="due-diligence"
                className="flex items-center gap-2"
              >
                <FileText className="h-4 w-4" />
                Due Diligence
              </TabsTrigger>
              <TabsTrigger
                value="financials"
                className="flex items-center gap-2"
              >
                <DollarSign className="h-4 w-4" />
                Financials
              </TabsTrigger>
              <TabsTrigger value="notes" className="flex items-center gap-2">
                <StickyNote className="h-4 w-4" />
                Notes
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Active Properties
                    </CardTitle>
                    <Building className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{totalProperties}</div>
                    <p className="text-xs text-muted-foreground">
                      {inProgressCount} in progress
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Completed Tasks
                    </CardTitle>
                    <CheckCircle className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{completedTasks}</div>
                    <p className="text-xs text-muted-foreground">
                      {completionRate}% completion rate
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Pending Reviews
                    </CardTitle>
                    <AlertCircle className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {totalTasks - completedTasks}
                    </div>
                    <p className="text-xs text-muted-foreground">2 urgent</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Total Investment
                    </CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      ${totalInvestment.toLocaleString()}
                    </div>
                    <p className="text-xs text-muted-foreground">USD</p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Due Diligence Progress</CardTitle>
                    <CardDescription>
                      Overall completion status across all properties
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Legal Documentation</span>
                        <span>85%</span>
                      </div>
                      <Progress value={85} className="h-2" />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Financial Analysis</span>
                        <span>60%</span>
                      </div>
                      <Progress value={60} className="h-2" />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Property Inspection</span>
                        <span>40%</span>
                      </div>
                      <Progress value={40} className="h-2" />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Market Research</span>
                        <span>90%</span>
                      </div>
                      <Progress value={90} className="h-2" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                    <CardDescription>
                      Latest updates on your properties and contacts
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Combine properties and contacts, sort by date, take first 5 */}
                      {[
                        ...properties.slice(0, 3).map((property) => ({
                          id: property.id,
                          type: "property",
                          title: property.title,
                          created_at: property.created_at,
                          description: `Property added: ${property.title}`,
                        })),
                        ...contacts.slice(0, 3).map((contact) => ({
                          id: contact.id,
                          type: "contact",
                          title: contact.name,
                          created_at: contact.created_at,
                          description: `Contact added: ${contact.name} (${contact.profession})`,
                        })),
                      ]
                        .sort(
                          (a, b) =>
                            new Date(b.created_at).getTime() -
                            new Date(a.created_at).getTime(),
                        )
                        .slice(0, 5)
                        .map((item, index) => (
                          <div
                            key={`${item.type}-${item.id}`}
                            className="flex items-center space-x-4"
                          >
                            <div
                              className={`w-2 h-2 rounded-full ${
                                item.type === "property"
                                  ? "bg-green-500"
                                  : "bg-blue-500"
                              }`}
                            ></div>
                            <div className="flex-1">
                              <p className="text-sm font-medium">
                                {item.description}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {new Date(item.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        ))}
                      {properties.length === 0 && contacts.length === 0 && (
                        <div className="text-center py-4">
                          <p className="text-sm text-muted-foreground">
                            No recent activity. Add your first property or
                            contact to get started.
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Properties Tab - Integrated with PropertySelector */}
            <TabsContent value="properties" className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Property Portfolio</h2>
                <PropertyFormDialog
                  triggerText="Add Property"
                  triggerIcon={<Plus className="h-4 w-4 mr-2" />}
                />
              </div>

              {/* Property Status Filter Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <Card
                  className={cn(
                    "cursor-pointer hover:shadow-md transition-all",
                    selectedStatusFilter === "interested"
                      ? "ring-2 ring-blue-500 bg-blue-50"
                      : "hover:bg-blue-50",
                  )}
                  onClick={() => setSelectedStatusFilter("interested")}
                >
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {interestedCount}
                    </div>
                    <div className="text-sm text-gray-600">Interested</div>
                  </CardContent>
                </Card>
                <Card
                  className={cn(
                    "cursor-pointer hover:shadow-md transition-all",
                    selectedStatusFilter === "in_progress"
                      ? "ring-2 ring-yellow-500 bg-yellow-50"
                      : "hover:bg-yellow-50",
                  )}
                  onClick={() => setSelectedStatusFilter("in_progress")}
                >
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-yellow-600">
                      {inProgressCount}
                    </div>
                    <div className="text-sm text-gray-600">In Progress</div>
                  </CardContent>
                </Card>
                <Card
                  className={cn(
                    "cursor-pointer hover:shadow-md transition-all",
                    selectedStatusFilter === "owned"
                      ? "ring-2 ring-green-500 bg-green-50"
                      : "hover:bg-green-50",
                  )}
                  onClick={() => setSelectedStatusFilter("owned")}
                >
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {ownedCount}
                    </div>
                    <div className="text-sm text-gray-600">Owned</div>
                  </CardContent>
                </Card>
                <Card
                  className={cn(
                    "cursor-pointer hover:shadow-md transition-all",
                    selectedStatusFilter === "Stored"
                      ? "ring-2 ring-gray-500 bg-gray-50"
                      : "hover:bg-gray-50",
                  )}
                  onClick={() => setSelectedStatusFilter("Stored")}
                >
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-gray-600">
                      {storedCount}
                    </div>
                    <div className="text-sm text-gray-600">Stored</div>
                  </CardContent>
                </Card>
              </div>

              {/* Properties Grid */}
              {filteredProperties.length > 0 ? (
                <PropertyGrid properties={transformedProperties} />
              ) : properties.length > 0 ? (
                <div className="text-center py-12">
                  <div className="mx-auto h-24 w-24 rounded-full bg-gray-100 flex items-center justify-center mb-6">
                    <Filter className="h-12 w-12 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No Properties Found
                  </h3>
                  <p className="text-gray-600 mb-6 max-w-md mx-auto">
                    No properties match the selected filter. Try selecting a
                    different status or add new properties.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => setSelectedStatusFilter("in_progress")}
                    className="mr-4"
                  >
                    Reset Filter
                  </Button>
                  <PropertyFormDialog
                    triggerText="Add Property"
                    triggerIcon={<Plus className="h-5 w-5 mr-2" />}
                    triggerClassName="bg-emerald-600 hover:bg-emerald-700 text-white"
                  />
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="mx-auto h-24 w-24 rounded-full bg-emerald-100 flex items-center justify-center mb-6">
                    <Building className="h-12 w-12 text-emerald-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No Properties Yet
                  </h3>
                  <p className="text-gray-600 mb-6 max-w-md mx-auto">
                    Start your real estate due diligence journey by adding your
                    first property. Track progress, manage documents, and
                    connect with professionals.
                  </p>
                  <PropertyFormDialog
                    triggerText="Add Your First Property"
                    triggerIcon={<Plus className="h-5 w-5 mr-2" />}
                    triggerClassName="bg-emerald-600 hover:bg-emerald-700 text-white"
                  />
                </div>
              )}
            </TabsContent>

            {/* Contacts Tab */}
            <TabsContent value="contacts" className="space-y-6">
              <ContactsTable onContactUpdated={handleDataRefresh} />

              {/* Recommended Professionals Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Recommended Professionals
                  </CardTitle>
                  <CardDescription>
                    Trusted service providers for Dominican Republic real estate
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* Legal Professionals */}
                    <div className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <Users className="h-4 w-4 text-blue-600" />
                        </div>
                        <h3 className="font-semibold">Legal Professionals</h3>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">
                        Specialized attorneys for property law, contracts, and
                        title verification
                      </p>
                      <div className="space-y-2">
                        <div className="text-xs">
                          <span className="font-medium">Services:</span> Title
                          search, contract review, legal documentation
                        </div>
                        <div className="text-xs">
                          <span className="font-medium">Avg. Cost:</span> $2,000
                          - $5,000
                        </div>
                      </div>
                    </div>

                    {/* Financial Advisors */}
                    <div className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                          <DollarSign className="h-4 w-4 text-green-600" />
                        </div>
                        <h3 className="font-semibold">Financial Advisors</h3>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">
                        Mortgage specialists and investment advisors familiar
                        with DR market
                      </p>
                      <div className="space-y-2">
                        <div className="text-xs">
                          <span className="font-medium">Services:</span>{" "}
                          Financing options, investment analysis, tax planning
                        </div>
                        <div className="text-xs">
                          <span className="font-medium">Avg. Cost:</span> $500 -
                          $2,000
                        </div>
                      </div>
                    </div>

                    {/* Property Inspectors */}
                    <div className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                          <Home className="h-4 w-4 text-orange-600" />
                        </div>
                        <h3 className="font-semibold">Property Inspectors</h3>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">
                        Certified inspectors for structural, environmental, and
                        safety assessments
                      </p>
                      <div className="space-y-2">
                        <div className="text-xs">
                          <span className="font-medium">Services:</span>{" "}
                          Structural inspection, environmental assessment,
                          surveys
                        </div>
                        <div className="text-xs">
                          <span className="font-medium">Avg. Cost:</span> $800 -
                          $2,500
                        </div>
                      </div>
                    </div>

                    {/* Real Estate Agents */}
                    <div className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                          <Building className="h-4 w-4 text-purple-600" />
                        </div>
                        <h3 className="font-semibold">Real Estate Agents</h3>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">
                        Local agents with expertise in Dominican Republic
                        property market
                      </p>
                      <div className="space-y-2">
                        <div className="text-xs">
                          <span className="font-medium">Services:</span>{" "}
                          Property search, market analysis, negotiation
                        </div>
                        <div className="text-xs">
                          <span className="font-medium">Avg. Cost:</span> 3-6%
                          commission
                        </div>
                      </div>
                    </div>

                    {/* Insurance Specialists */}
                    <div className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                          <AlertCircle className="h-4 w-4 text-red-600" />
                        </div>
                        <h3 className="font-semibold">Insurance Specialists</h3>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">
                        Property insurance experts for comprehensive coverage
                        options
                      </p>
                      <div className="space-y-2">
                        <div className="text-xs">
                          <span className="font-medium">Services:</span>{" "}
                          Property insurance, liability coverage, risk
                          assessment
                        </div>
                        <div className="text-xs">
                          <span className="font-medium">Avg. Cost:</span> $300 -
                          $1,200/year
                        </div>
                      </div>
                    </div>

                    {/* Property Managers */}
                    <div className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center">
                          <Settings className="h-4 w-4 text-teal-600" />
                        </div>
                        <h3 className="font-semibold">Property Managers</h3>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">
                        Professional management services for rental and
                        maintenance
                      </p>
                      <div className="space-y-2">
                        <div className="text-xs">
                          <span className="font-medium">Services:</span> Tenant
                          management, maintenance, rent collection
                        </div>
                        <div className="text-xs">
                          <span className="font-medium">Avg. Cost:</span> 8-12%
                          of rental income
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-start gap-3">
                      <InfoIcon className="h-5 w-5 text-blue-600 mt-0.5" />
                      <div>
                        <h4 className="font-medium text-blue-900 mb-1">
                          Need Help Finding Professionals?
                        </h4>
                        <p className="text-sm text-blue-700">
                          Add contacts from your network or reach out to our
                          recommended partners. All professionals listed have
                          experience with Dominican Republic real estate
                          transactions.
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Due Diligence Tab */}
            <TabsContent value="due-diligence" className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Due Diligence Checklist</h2>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Task
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-500" />
                      Completed Tasks
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                        <div>
                          <p className="font-medium">Title Search</p>
                          <p className="text-sm text-muted-foreground">
                            Property A
                          </p>
                        </div>
                        <Badge variant="default">Complete</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                        <div>
                          <p className="font-medium">Property Survey</p>
                          <p className="text-sm text-muted-foreground">
                            Property B
                          </p>
                        </div>
                        <Badge variant="default">Complete</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                        <div>
                          <p className="font-medium">
                            Environmental Assessment
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Property A
                          </p>
                        </div>
                        <Badge variant="default">Complete</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="h-5 w-5 text-yellow-500" />
                      Pending Tasks
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                        <div>
                          <p className="font-medium">Building Inspection</p>
                          <p className="text-sm text-muted-foreground">
                            Property A - Due: Dec 15
                          </p>
                        </div>
                        <Badge variant="secondary">Pending</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                        <div>
                          <p className="font-medium">Financial Verification</p>
                          <p className="text-sm text-muted-foreground">
                            Property B - Due: Dec 20
                          </p>
                        </div>
                        <Badge variant="secondary">Pending</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                        <div>
                          <p className="font-medium">Legal Documentation</p>
                          <p className="text-sm text-muted-foreground">
                            Property C - Overdue
                          </p>
                        </div>
                        <Badge variant="destructive">Urgent</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Financials Tab */}
            <TabsContent value="financials" className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Financial Overview</h2>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Transaction
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Total Investment</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-green-600">
                      ${totalInvestment.toLocaleString()}
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">
                      Across {totalProperties} properties
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Due Diligence Costs</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-blue-600">
                      $45,000
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">
                      Legal, inspection, surveys
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Projected ROI</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-purple-600">
                      12.5%
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">
                      Annual return estimate
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Cost Breakdown by Property</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {properties.map((property) => (
                      <div
                        key={property.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div>
                          <p className="font-medium">{property.title}</p>
                          <p className="text-sm text-muted-foreground">
                            Purchase + Due Diligence
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">
                            {property.currency_type === "USD" ? "$" : "RD$"}
                            {(
                              property.acquisition_price ||
                              property.listing_price ||
                              0
                            ).toLocaleString()}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Est. $5k DD costs
                          </p>
                        </div>
                      </div>
                    ))}
                    {properties.length === 0 && (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">
                          No properties to display. Add your first property to
                          see financial breakdown.
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Notes Tab */}
            <TabsContent value="notes" className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Project Notes</h2>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Note
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Note</CardTitle>
                    <CardDescription>
                      Add a new note or observation
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <Select>
                        <SelectTrigger>
                          <SelectValue placeholder="Select property" />
                        </SelectTrigger>
                        <SelectContent>
                          {properties.map((property) => (
                            <SelectItem key={property.id} value={property.id}>
                              {property.title}
                            </SelectItem>
                          ))}
                          {properties.length === 0 && (
                            <SelectItem value="none" disabled>
                              No properties available
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                      <Textarea
                        placeholder="Enter your note here..."
                        className="min-h-32"
                      />
                      <Button className="w-full">Save Note</Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recent Notes</CardTitle>
                    <CardDescription>
                      Your latest observations and reminders
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {properties.slice(0, 3).map((property, index) => (
                        <div
                          key={property.id}
                          className="p-4 border rounded-lg"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <Badge variant="outline">{property.title}</Badge>
                            <span className="text-xs text-muted-foreground">
                              {new Date(
                                property.created_at,
                              ).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm">
                            Property added to portfolio for due diligence
                            tracking.
                          </p>
                        </div>
                      ))}
                      {properties.length === 0 && (
                        <div className="text-center py-8">
                          <p className="text-muted-foreground">
                            No notes yet. Add properties and start taking notes
                            to track your due diligence process.
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </SubscriptionCheck>
  );
}
