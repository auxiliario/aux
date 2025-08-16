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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Search,
  Filter,
  Edit3,
  Plus,
  X,
  Star,
  Scale,
  DollarSign,
  ClipboardCheck,
  Home,
  Users,
  Mail,
  Trash2,
  MessageCircle,
  Globe,
} from "lucide-react";
import { createClient as createBrowserClient } from "../../supabase/client";
import { Database } from "@/types/supabase";
import AddContactForm from "@/components/add-contact-form";
import { cn } from "@/lib/utils";

type Contact = Database["public"]["Tables"]["contacts"]["Row"];
type Property = {
  id: string;
  title: string;
};

interface ContactsTableProps {
  onContactUpdated?: () => void;
}

export default function ContactsTable({
  onContactUpdated,
}: ContactsTableProps = {}) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [contactProperties, setContactProperties] = useState<{
    [contactId: string]: Property[];
  }>({});
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProperty, setSelectedProperty] = useState<string>("all");
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  const supabase = createBrowserClient();

  // Get current user and fetch data
  useEffect(() => {
    const getUser = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        setCurrentUser(user);

        if (user) {
          await Promise.all([
            fetchContacts(user.id),
            fetchProperties(user.id),
            fetchContactProperties(user.id),
          ]);
        }
      } catch (error) {
        console.error("Error getting user:", error);
      } finally {
        setIsLoading(false);
      }
    };

    getUser();
  }, []);

  const fetchContacts = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("contacts")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching contacts:", error);
      } else {
        setContacts(data || []);
      }
    } catch (error) {
      console.error("Error in fetchContacts:", error);
    }
  };

  const fetchProperties = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("properties")
        .select("id, title")
        .eq("user_id", userId)
        .order("title", { ascending: true });

      if (error) {
        console.error("Error fetching properties:", error);
      } else {
        setProperties(data || []);
      }
    } catch (error) {
      console.error("Error in fetchProperties:", error);
    }
  };

  const fetchContactProperties = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("contact_properties")
        .select(
          `
          contact_id,
          property_id,
          properties!inner(id, title)
        `,
        )
        .eq("properties.user_id", userId);

      if (error) {
        console.error("Error fetching contact properties:", error);
      } else {
        // Group properties by contact_id
        const grouped: { [contactId: string]: Property[] } = {};
        data?.forEach((cp: any) => {
          if (!grouped[cp.contact_id]) {
            grouped[cp.contact_id] = [];
          }
          grouped[cp.contact_id].push({
            id: cp.properties.id,
            title: cp.properties.title,
          });
        });
        setContactProperties(grouped);
      }
    } catch (error) {
      console.error("Error in fetchContactProperties:", error);
    }
  };

  // Filter contacts based on search and property selection
  useEffect(() => {
    let filtered = contacts;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(
        (contact) =>
          contact.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          contact.profession.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (contact.specification &&
            contact.specification
              .toLowerCase()
              .includes(searchTerm.toLowerCase())) ||
          (contact.email &&
            contact.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (contact.phone_number && contact.phone_number.includes(searchTerm)),
      );
    }

    // Filter by property
    if (selectedProperty !== "all") {
      if (selectedProperty === "none") {
        filtered = filtered.filter(
          (contact) =>
            !contactProperties[contact.id] ||
            contactProperties[contact.id].length === 0,
        );
      } else {
        filtered = filtered.filter((contact) =>
          contactProperties[contact.id]?.some((p) => p.id === selectedProperty),
        );
      }
    }

    setFilteredContacts(filtered);
  }, [contacts, searchTerm, selectedProperty, contactProperties]);

  const getContactProperties = (contactId: string) => {
    return contactProperties[contactId] || [];
  };

  const formatPhoneNumber = (phone: string | null) => {
    if (!phone) return "N/A";
    const cleaned = phone.replace(/\D/g, "");
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }
    return phone;
  };

  const getProfessionIcon = (profession: string) => {
    switch (profession) {
      case "Legal Professionals":
        return <Scale className="h-4 w-4" />;
      case "Financial Advisors":
        return <DollarSign className="h-4 w-4" />;
      case "Property Inspectors":
        return <ClipboardCheck className="h-4 w-4" />;
      case "Real Estate Agent":
        return <Home className="h-4 w-4" />;
      default:
        return <Users className="h-4 w-4" />;
    }
  };

  const getProfessionAbbreviation = (profession: string) => {
    switch (profession) {
      case "Legal Professionals":
        return "LP";
      case "Financial Advisors":
        return "FA";
      case "Property Inspectors":
        return "PI";
      case "Real Estate Agent":
        return "REA";
      default:
        return "OTH";
    }
  };

  const generateGoogleContactsUrl = (contact: Contact) => {
    const params = new URLSearchParams();
    params.append("name", contact.name);
    if (contact.email) params.append("email", contact.email);
    if (contact.phone_number) params.append("phone", contact.phone_number);
    if (contact.website) params.append("url", contact.website);
    if (contact.notes) params.append("notes", contact.notes);

    return `https://contacts.google.com/person/c?${params.toString()}`;
  };

  const generateWhatsAppUrl = (contact: Contact) => {
    if (!contact.phone_number) return "#";
    const cleaned = contact.phone_number.replace(/\D/g, "");
    return `https://wa.me/${cleaned}`;
  };

  const handleDeleteContact = async (contactId: string) => {
    if (!currentUser) return;

    if (!confirm("Are you sure you want to delete this contact?")) {
      return;
    }

    try {
      const { error } = await supabase
        .from("contacts")
        .delete()
        .eq("id", contactId)
        .eq("user_id", currentUser.id);

      if (error) {
        console.error("Error deleting contact:", error);
        alert("Error deleting contact. Please try again.");
        return;
      }

      // Update local state
      setContacts((prev) => prev.filter((contact) => contact.id !== contactId));

      if (onContactUpdated) {
        onContactUpdated();
      }
    } catch (error) {
      console.error("Error in handleDeleteContact:", error);
      alert("Error deleting contact. Please try again.");
    }
  };

  const renderDisplayCell = (contact: Contact, field: keyof Contact) => {
    const value = contact[field];

    // Display mode only - no editing
    const displayValue = () => {
      if (field === "profession") {
        return (
          <div className="flex items-center gap-2">
            {getProfessionIcon(value?.toString() || "")}
            <Badge variant="secondary" className="text-xs font-medium">
              {getProfessionAbbreviation(value?.toString() || "")}
            </Badge>
          </div>
        );
      }
      if (field === "phone_number") {
        return (
          <Badge variant="outline" className="text-xs font-medium">
            {formatPhoneNumber(value as string | null)}
          </Badge>
        );
      }
      if (field === "name") {
        return (
          <Badge variant="default" className="text-xs font-medium">
            {value?.toString() || "N/A"}
          </Badge>
        );
      }
      return (
        <Badge variant="outline" className="text-xs font-medium">
          {value?.toString() || "N/A"}
        </Badge>
      );
    };

    return (
      <div className="p-1 rounded min-h-[24px] flex items-center">
        <span className="flex-1">{displayValue()}</span>
      </div>
    );
  };

  const handleContactAdded = () => {
    if (currentUser) {
      fetchContacts(currentUser.id);
      fetchContactProperties(currentUser.id);
    }
    if (onContactUpdated) {
      onContactUpdated();
    }
  };

  const handleEditContact = (contact: Contact) => {
    console.log("Opening edit dialog for contact:", contact.id);
    setEditingContact(contact);
  };

  if (isLoading) {
    return (
      <div className="w-full bg-white p-6">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading contacts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-white">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl font-semibold">
                Professional Contacts
              </CardTitle>
              <CardDescription>
                Manage your real estate professional network
              </CardDescription>
            </div>
            <AddContactForm
              onContactAdded={handleContactAdded}
              editingContact={editingContact}
              onEditComplete={() => setEditingContact(null)}
              triggerText="Add Contact"
            />
          </div>

          {/* Filters */}
          <div className="flex items-center gap-4 mt-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search contacts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <Select
                value={selectedProperty}
                onValueChange={setSelectedProperty}
              >
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by property" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Properties</SelectItem>
                  <SelectItem value="none">No Property</SelectItem>
                  {properties.map((property) => (
                    <SelectItem key={property.id} value={property.id}>
                      {property.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {filteredContacts.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto h-24 w-24 rounded-full bg-gray-100 flex items-center justify-center mb-6">
                <Search className="h-12 w-12 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {contacts.length === 0 ? "No Contacts Yet" : "No Results Found"}
              </h3>
              <p className="text-gray-600 mb-6">
                {contacts.length === 0
                  ? "Start building your professional network by adding your first contact."
                  : "Try adjusting your search or filter criteria."}
              </p>
              {contacts.length === 0 && (
                <AddContactForm
                  onContactAdded={handleContactAdded}
                  triggerText="Add Your First Contact"
                  triggerClassName="bg-emerald-600 hover:bg-emerald-700 text-white"
                />
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[200px]">Name</TableHead>
                    <TableHead className="w-[150px]">Profession</TableHead>
                    <TableHead className="w-[150px]">Property</TableHead>
                    <TableHead className="w-[150px]">Phone</TableHead>
                    <TableHead className="w-[150px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredContacts.map((contact) => (
                    <TableRow key={contact.id} className="hover:bg-gray-50">
                      <TableCell className="font-medium">
                        {renderDisplayCell(contact, "name")}
                      </TableCell>
                      <TableCell>
                        {renderDisplayCell(contact, "profession")}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {(() => {
                            const properties = getContactProperties(contact.id);
                            if (properties.length === 0) {
                              return (
                                <Badge
                                  variant="outline"
                                  className="text-xs font-medium text-gray-500"
                                >
                                  None
                                </Badge>
                              );
                            } else if (properties.length === 1) {
                              return (
                                <Badge
                                  key={properties[0].id}
                                  variant="outline"
                                  className="text-xs font-medium"
                                >
                                  {properties[0].title}
                                </Badge>
                              );
                            } else {
                              return (
                                <Badge
                                  variant="outline"
                                  className="text-xs font-medium"
                                >
                                  {properties[0].title} +{properties.length - 1}
                                </Badge>
                              );
                            }
                          })()}
                        </div>
                      </TableCell>
                      <TableCell>
                        {renderDisplayCell(contact, "phone_number")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditContact(contact)}
                            className="h-8 w-8 p-0"
                            title="Edit Contact"
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                          {contact.email && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();

                                const mailtoLink = `mailto:${contact.email}`;

                                // Method 1: Try window.location.href first
                                try {
                                  window.location.href = mailtoLink;
                                } catch (error) {
                                  console.warn(
                                    "Method 1 failed, trying method 2:",
                                    error,
                                  );

                                  // Method 2: Create and append link to DOM
                                  try {
                                    const link = document.createElement("a");
                                    link.href = mailtoLink;
                                    link.style.display = "none";
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                  } catch (error2) {
                                    console.warn(
                                      "Method 2 failed, trying method 3:",
                                      error2,
                                    );

                                    // Method 3: Use window.open as fallback
                                    try {
                                      window.open(mailtoLink, "_self");
                                    } catch (error3) {
                                      console.error(
                                        "All methods failed:",
                                        error3,
                                      );
                                      // Final fallback: copy email to clipboard
                                      if (navigator.clipboard) {
                                        navigator.clipboard
                                          .writeText(contact.email)
                                          .then(() => {
                                            alert(
                                              `Email address copied to clipboard: ${contact.email}`,
                                            );
                                          })
                                          .catch(() => {
                                            alert(
                                              `Please manually copy this email: ${contact.email}`,
                                            );
                                          });
                                      } else {
                                        alert(
                                          `Please manually copy this email: ${contact.email}`,
                                        );
                                      }
                                    }
                                  }
                                }
                              }}
                              className="h-8 w-8 p-0"
                              title="Send Email"
                            >
                              <Mail className="h-3 w-3" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              window.open(
                                generateGoogleContactsUrl(contact),
                                "_blank",
                              )
                            }
                            className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700"
                            title="Add to Google Contacts"
                          >
                            <div className="h-3 w-3 rounded-full bg-blue-600 text-white text-[8px] font-bold flex items-center justify-center">
                              G
                            </div>
                          </Button>
                          {contact.website && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                try {
                                  let url = contact.website;
                                  if (
                                    url &&
                                    !url.startsWith("http://") &&
                                    !url.startsWith("https://")
                                  ) {
                                    url = `https://${url}`;
                                  }
                                  // Validate URL before opening
                                  new URL(url);
                                  window.open(
                                    url,
                                    "_blank",
                                    "noopener,noreferrer",
                                  );
                                } catch (error) {
                                  console.error(
                                    "Invalid website URL:",
                                    contact.website,
                                    error,
                                  );
                                  alert(
                                    `Invalid website URL: ${contact.website}`,
                                  );
                                }
                              }}
                              className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700"
                              title="Visit Website"
                            >
                              <Globe className="h-3 w-3" />
                            </Button>
                          )}
                          {contact.phone_number && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                window.open(
                                  generateWhatsAppUrl(contact),
                                  "_blank",
                                )
                              }
                              className="h-8 w-8 p-0 text-green-600 hover:text-green-700"
                              title="WhatsApp"
                            >
                              <MessageCircle className="h-3 w-3" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteContact(contact.id)}
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                            title="Delete Contact"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
