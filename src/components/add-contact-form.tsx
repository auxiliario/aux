"use client";

import React, { useState, useEffect } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Plus,
  User,
  Phone,
  Mail,
  Globe,
  AlertCircle,
  X,
  ChevronDown,
  Building,
} from "lucide-react";
import { createClient as createBrowserClient } from "../../supabase/client";
import { Database } from "@/types/supabase";

// Profession enum options
const PROFESSION_OPTIONS = [
  "Legal Professionals",
  "Financial Advisors",
  "Property Inspectors",
  "Real Estate Agent",
  "Others",
] as const;

// Specification options based on profession
const SPECIFICATION_OPTIONS = {
  "Legal Professionals": [
    "Real Estate Attorney",
    "Property Law Specialist",
    "Contract Lawyer",
    "Title Attorney",
    "Zoning Lawyer",
  ],
  "Financial Advisors": [
    "Mortgage Specialist",
    "Investment Advisor",
    "Banking Specialist",
    "Tax Advisor",
    "Financial Planner",
  ],
  "Property Inspectors": [
    "Structural Inspector",
    "Environmental Inspector",
    "Surveyors",
    "Home Inspector",
    "Building Inspector",
  ],
  "Real Estate Agent": [
    "Buyer's Agent",
    "Seller's Agent",
    "Commercial Agent",
    "Residential Agent",
    "Property Manager",
  ],
  Others: ["Architect", "Contractor", "Insurance Agent", "Appraiser", "Other"],
} as const;

type Profession = (typeof PROFESSION_OPTIONS)[number];

interface Property {
  id: string;
  title: string;
}

interface ContactFormData {
  id?: string;
  name: string;
  profession: Profession | "";
  specification: string;
  phone_number: string;
  email: string;
  website: string;
  rating?: number;
}

// Use Supabase generated types
type Contact = Database["public"]["Tables"]["contacts"]["Row"];
type ContactInsert = Database["public"]["Tables"]["contacts"]["Insert"];
type ContactUpdate = Database["public"]["Tables"]["contacts"]["Update"];

interface AddContactFormProps {
  onContactAdded?: () => void;
  editingContact?: Contact | null;
  onEditComplete?: () => void;
  triggerText?: string;
  triggerClassName?: string;
}

export default function AddContactForm({
  onContactAdded,
  editingContact = null,
  onEditComplete,
  triggerText = "Add Contact",
  triggerClassName = "bg-white",
}: AddContactFormProps) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedProperties, setSelectedProperties] = useState<string[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [formData, setFormData] = useState<ContactFormData>({
    name: "",
    profession: "",
    specification: "none",
    phone_number: "",
    email: "",
    website: "",
    rating: 0,
  });
  const [isPropertiesOpen, setIsPropertiesOpen] = useState(false);

  // Initialize form data when editing
  useEffect(() => {
    if (editingContact) {
      console.log("Initializing edit form for contact:", editingContact);
      setFormData({
        id: editingContact.id,
        name: editingContact.name,
        profession: editingContact.profession as Profession,
        specification: editingContact.specification || "none",
        phone_number: editingContact.phone_number || "",
        email: editingContact.email || "",
        website: editingContact.website || "",
        rating: editingContact.rating || 0,
      });
      // Fetch associated properties for editing
      fetchContactProperties(editingContact.id);
      setOpen(true);
    } else {
      // Reset form when not editing
      setFormData({
        name: "",
        profession: "",
        specification: "none",
        phone_number: "",
        email: "",
        website: "",
        rating: 0,
      });
      setSelectedProperties([]);
      setIsPropertiesOpen(false);
    }
  }, [editingContact]);

  // Fetch contact properties for editing
  const fetchContactProperties = async (contactId: string) => {
    try {
      const { data, error } = await supabase
        .from("contact_properties")
        .select("property_id")
        .eq("contact_id", contactId);

      if (error) {
        console.error("Error fetching contact properties:", error);
      } else {
        const propertyIds = data?.map((cp) => cp.property_id) || [];
        setSelectedProperties(propertyIds);
      }
    } catch (error) {
      console.error("Error in fetchContactProperties:", error);
    }
  };

  const supabase = createBrowserClient();

  // Get current user and fetch properties
  useEffect(() => {
    const getUser = async () => {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) {
          console.error("Authentication error:", authError);
          return;
        }

        setCurrentUser(user);

        if (user) {
          // Test database connection first
          try {
            const { error: testError } = await supabase
              .from("contacts")
              .select("count", { count: "exact", head: true })
              .limit(0);

            if (testError) {
              console.error("Database connection test failed:", testError);
              // Try to refresh the schema
              await supabase.auth.refreshSession();
            }
          } catch (testErr) {
            console.error("Schema test error:", testErr);
          }

          // Fetch user's properties
          const { data: properties = [], error } = await supabase
            .from("properties")
            .select("id, title")
            .eq("user_id", user.id)
            .order("title", { ascending: true });

          if (error) {
            console.error("Error fetching properties:", error);
          } else {
            setProperties(properties);
          }
        }
      } catch (error) {
        console.error("Error getting user:", error);
      }
    };

    getUser();
  }, []);

  const handleInputChange = (field: keyof ContactFormData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: field === "rating" ? (value ? parseFloat(value) : 0) : value,
    }));

    // Reset specification when profession changes
    if (field === "profession") {
      setFormData((prev) => ({
        ...prev,
        specification: "none",
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      console.error("No user found");
      alert("Authentication error. Please refresh and try again.");
      return;
    }

    // Validate required fields
    if (!formData.name.trim()) {
      alert("Name is required");
      return;
    }

    if (!formData.profession || formData.profession === "") {
      alert("Profession is required");
      return;
    }

    setIsLoading(true);

    try {
      // Ensure we have a fresh session
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError || !session) {
        throw new Error(
          "Authentication session expired. Please refresh and try again.",
        );
      }

      // Prepare contact data with proper typing
      const contactData: ContactInsert = {
        name: formData.name.trim(),
        profession: formData.profession as any, // Type assertion for enum
        specification:
          formData.specification === "none" || !formData.specification
            ? null
            : formData.specification,
        associated_property_id: null, // Keep for backward compatibility
        phone_number: formData.phone_number?.trim() || null,
        email: formData.email?.trim() || null,
        website: formData.website?.trim() || null,
        rating:
          typeof formData.rating === "number" &&
          formData.rating >= 0 &&
          formData.rating <= 5
            ? formData.rating
            : 0,
        notes: null,
        user_id: currentUser.id,
      };

      console.log("Submitting contact data:", contactData);

      let result;
      if (editingContact) {
        // Update existing contact
        const updateData: ContactUpdate = {
          ...contactData,
          updated_at: new Date().toISOString(),
        };

        result = await supabase
          .from("contacts")
          .update(updateData)
          .eq("id", editingContact.id)
          .eq("user_id", currentUser.id)
          .select()
          .single();

        if (!result.error) {
          // Update contact properties
          await updateContactProperties(editingContact.id, selectedProperties);
        }
      } else {
        // Create new contact
        result = await supabase
          .from("contacts")
          .insert([contactData])
          .select()
          .single();

        if (!result.error && selectedProperties.length > 0) {
          // Add contact properties
          await updateContactProperties(result.data.id, selectedProperties);
        }
      }

      if (result.error) {
        console.error("Supabase error:", result.error);
        throw result.error;
      }

      console.log("Contact saved successfully:", result.data);

      // Reset form
      setFormData({
        name: "",
        profession: "",
        specification: "none",
        phone_number: "",
        email: "",
        website: "",
        rating: 0,
      });
      setSelectedProperties([]);
      setIsPropertiesOpen(false);

      setOpen(false);

      if (onContactAdded) {
        onContactAdded();
      }

      if (editingContact && onEditComplete) {
        onEditComplete();
      }

      // Show success message
      alert(
        editingContact
          ? "Contact updated successfully!"
          : "Contact added successfully!",
      );
    } catch (error: any) {
      console.error("Error saving contact:", error);

      // Provide more specific error messages
      let errorMessage = "Error adding contact. Please try again.";

      if (error?.message) {
        if (error.message.includes("duplicate key")) {
          errorMessage = "A contact with this information already exists.";
        } else if (error.message.includes("foreign key")) {
          errorMessage =
            "Invalid property selection. Please refresh and try again.";
        } else if (error.message.includes("check constraint")) {
          errorMessage = "Invalid data format. Please check your inputs.";
        } else if (
          error.message.includes("schema cache") ||
          error.message.includes("table")
        ) {
          errorMessage =
            "Database connection issue. Please refresh the page and try again.";
        } else if (
          error.message.includes("session") ||
          error.message.includes("auth")
        ) {
          errorMessage =
            "Authentication expired. Please refresh the page and sign in again.";
        } else {
          errorMessage = `Database error: ${error.message}`;
        }
      }

      alert(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const getSpecificationOptions = () => {
    if (!formData.profession || formData.profession === "") return [];
    return SPECIFICATION_OPTIONS[formData.profession] || [];
  };

  // Update contact properties in junction table
  const updateContactProperties = async (
    contactId: string,
    propertyIds: string[],
  ) => {
    try {
      // First, delete existing associations
      await supabase
        .from("contact_properties")
        .delete()
        .eq("contact_id", contactId);

      // Then, insert new associations
      if (propertyIds.length > 0) {
        const contactProperties = propertyIds.map((propertyId) => ({
          contact_id: contactId,
          property_id: propertyId,
        }));

        const { error } = await supabase
          .from("contact_properties")
          .insert(contactProperties);

        if (error) {
          console.error("Error updating contact properties:", error);
          throw error;
        }
      }
    } catch (error) {
      console.error("Error in updateContactProperties:", error);
      throw error;
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(newOpen) => {
        setOpen(newOpen);
        if (!newOpen && editingContact && onEditComplete) {
          onEditComplete();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          className={`${triggerClassName} inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-emerald-600 hover:bg-emerald-700 text-white shadow h-9 px-4 py-2`}
        >
          <Plus className="h-4 w-4 mr-2" />
          {triggerText}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            {editingContact ? "Edit Contact" : "Add New Contact"}
          </DialogTitle>
          <DialogDescription>
            {editingContact
              ? "Update contact information and associated properties."
              : "Add a new professional contact to your network."}
          </DialogDescription>
          {!currentUser && (
            <div className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
              <AlertCircle className="h-4 w-4 text-yellow-600" />
              <span className="text-sm text-yellow-800">
                Authentication required. Please refresh if you encounter issues.
              </span>
            </div>
          )}
        </DialogHeader>

        <Card className="bg-white border-0 shadow-none">
          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Name Field */}
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter contact name"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  required
                  className="bg-white"
                />
              </div>

              {/* Profession Field */}
              <div className="space-y-2">
                <Label htmlFor="profession">Profession *</Label>
                <Select
                  value={formData.profession || undefined}
                  onValueChange={(value) =>
                    handleInputChange("profession", value || "")
                  }
                  required
                >
                  <SelectTrigger className="bg-white">
                    <SelectValue placeholder="Select profession" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {PROFESSION_OPTIONS.map((profession) => (
                      <SelectItem key={profession} value={profession}>
                        {profession}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Specification Field */}
              <div className="space-y-2">
                <Label htmlFor="specification">Specification</Label>
                <Select
                  value={formData.specification || "none"}
                  onValueChange={(value) =>
                    handleInputChange("specification", value || "none")
                  }
                  disabled={!formData.profession}
                >
                  <SelectTrigger className="bg-white">
                    <SelectValue placeholder="Select specification" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="none">No specification</SelectItem>
                    {getSpecificationOptions().map((spec) => (
                      <SelectItem key={spec} value={spec}>
                        {spec}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Associated Properties Field - Collapsible */}
              <div className="space-y-2">
                <Collapsible
                  open={isPropertiesOpen}
                  onOpenChange={setIsPropertiesOpen}
                >
                  <CollapsibleTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-between bg-white"
                    >
                      <div className="flex items-center gap-2">
                        <Building className="h-4 w-4" />
                        <span>
                          Associated Properties
                          {selectedProperties.length > 0 && (
                            <span className="ml-2 text-emerald-600 font-medium">
                              ({selectedProperties.length} selected)
                            </span>
                          )}
                        </span>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${isPropertiesOpen ? "rotate-180" : ""}`}
                      />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-2">
                    <div className="text-sm text-gray-600 px-1">
                      Select multiple properties (optional):
                    </div>
                    <div className="max-h-40 overflow-y-auto border rounded-md p-3 bg-white space-y-2">
                      {properties.length === 0 ? (
                        <div className="text-sm text-gray-500 text-center py-4">
                          No properties available. Add properties first.
                        </div>
                      ) : (
                        properties.map((property) => (
                          <div
                            key={property.id}
                            className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded"
                          >
                            <input
                              type="checkbox"
                              id={`property-${property.id}`}
                              checked={selectedProperties.includes(property.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedProperties((prev) => [
                                    ...prev,
                                    property.id,
                                  ]);
                                } else {
                                  setSelectedProperties((prev) =>
                                    prev.filter((id) => id !== property.id),
                                  );
                                }
                              }}
                              className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                            />
                            <Label
                              htmlFor={`property-${property.id}`}
                              className="text-sm font-normal cursor-pointer flex-1"
                            >
                              {property.title}
                            </Label>
                          </div>
                        ))
                      )}
                    </div>
                    {selectedProperties.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-3 p-2 bg-emerald-50 rounded-md">
                        {selectedProperties.map((propertyId) => {
                          const property = properties.find(
                            (p) => p.id === propertyId,
                          );
                          return property ? (
                            <div
                              key={propertyId}
                              className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-xs px-2 py-1 rounded-full"
                            >
                              <span>{property.title}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedProperties((prev) =>
                                    prev.filter((id) => id !== propertyId),
                                  )
                                }
                                className="hover:bg-emerald-200 rounded-full p-0.5 ml-1"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ) : null;
                        })}
                      </div>
                    )}
                  </CollapsibleContent>
                </Collapsible>
              </div>

              {/* Phone Number Field */}
              <div className="space-y-2">
                <Label
                  htmlFor="phone_number"
                  className="flex items-center gap-2"
                >
                  <Phone className="h-4 w-4" />
                  Phone Number
                </Label>
                <Input
                  id="phone_number"
                  type="tel"
                  placeholder="(xxx) xxx-xxxx"
                  value={formData.phone_number}
                  onChange={(e) => {
                    // Format phone number as user types
                    const input = e.target.value;
                    const cleaned = input.replace(/\D/g, "");
                    let formatted = cleaned;

                    if (cleaned.length >= 6) {
                      formatted = `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6, 10)}`;
                    } else if (cleaned.length >= 3) {
                      formatted = `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`;
                    }

                    // Limit to 10 digits max
                    if (cleaned.length <= 10) {
                      handleInputChange("phone_number", formatted);
                    }
                  }}
                  className="bg-white"
                />
              </div>

              {/* Email Field */}
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter email address"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  className="bg-white"
                />
              </div>

              {/* Website Field */}
              <div className="space-y-2">
                <Label htmlFor="website" className="flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  Website
                </Label>
                <Input
                  id="website"
                  type="url"
                  placeholder="Enter website URL (e.g., example.com)"
                  value={formData.website}
                  onChange={(e) => {
                    let value = e.target.value;
                    // Auto-format website URL
                    if (
                      value &&
                      !value.startsWith("http://") &&
                      !value.startsWith("https://")
                    ) {
                      // Only add https:// if the user has entered something that looks like a domain
                      if (value.includes(".") && !value.includes(" ")) {
                        value = `https://${value}`;
                      }
                    }
                    handleInputChange("website", value);
                  }}
                  className="bg-white"
                />
              </div>

              {/* Rating Field */}
              <div className="space-y-2">
                <Label htmlFor="rating">Rating (0-5)</Label>
                <Input
                  id="rating"
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  placeholder="Enter rating (0-5)"
                  value={formData.rating || ""}
                  onChange={(e) => handleInputChange("rating", e.target.value)}
                  className="bg-white"
                />
              </div>

              {/* Submit Button */}
              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isLoading || !formData.name || !formData.profession}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {isLoading
                    ? editingContact
                      ? "Updating..."
                      : "Adding..."
                    : editingContact
                      ? "Update Contact"
                      : "Add Contact"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  );
}
