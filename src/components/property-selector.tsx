"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Home, Search } from "lucide-react";
import PropertyCard from "@/components/property-card";
import { cn } from "@/lib/utils";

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
}

interface PropertySelectorProps {
  properties?: Property[];
  selectedPropertyId?: string | null;
  onAddProperty?: () => void;
  onEditProperty?: (id: string) => void;
  onSelectProperty?: (id: string) => void;
}

export default function PropertySelector({
  properties = [],
  selectedPropertyId = null,
  onAddProperty,
  onEditProperty,
  onSelectProperty,
}: PropertySelectorProps) {
  const hasProperties = properties.length > 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                  <Home className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-bold text-gray-900">
                    Property Selector
                  </CardTitle>
                  <CardDescription className="text-gray-600">
                    {hasProperties
                      ? `Manage your ${properties.length} propert${properties.length === 1 ? "y" : "ies"} and track due diligence progress`
                      : "Start building your real estate portfolio"}
                  </CardDescription>
                </div>
              </div>
              <Button
                onClick={onAddProperty}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                aria-label="Add new property"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Property
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            {hasProperties ? (
              <div className="space-y-6">
                {/* Properties Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {properties.map((property) => (
                    <PropertyCard
                      key={property.id}
                      property={property}
                      isSelected={selectedPropertyId === property.id}
                      onSelect={onSelectProperty}
                      onEdit={onEditProperty}
                    />
                  ))}
                </div>

                {/* Summary Stats */}
                <div className="mt-8 pt-6 border-t border-gray-200">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-gray-900">
                        {properties.length}
                      </div>
                      <div className="text-sm text-gray-600">
                        Total Properties
                      </div>
                    </div>
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">
                        {
                          properties.filter(
                            (p) => p.property_status === "interested",
                          ).length
                        }
                      </div>
                      <div className="text-sm text-gray-600">Interested</div>
                    </div>
                    <div className="text-center p-4 bg-yellow-50 rounded-lg">
                      <div className="text-2xl font-bold text-yellow-600">
                        {
                          properties.filter(
                            (p) => p.property_status === "in_progress",
                          ).length
                        }
                      </div>
                      <div className="text-sm text-gray-600">In Progress</div>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {
                          properties.filter(
                            (p) => p.property_status === "owned",
                          ).length
                        }
                      </div>
                      <div className="text-sm text-gray-600">Owned</div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Empty State */
              <div className="text-center py-12">
                <div className="mx-auto h-24 w-24 rounded-full bg-emerald-100 flex items-center justify-center mb-6">
                  <Search className="h-12 w-12 text-emerald-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No Properties Yet
                </h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  Start your real estate due diligence journey by adding your
                  first property. Track progress, manage documents, and connect
                  with professionals.
                </p>
                <Button
                  onClick={onAddProperty}
                  size="lg"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Add Your First Property
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
