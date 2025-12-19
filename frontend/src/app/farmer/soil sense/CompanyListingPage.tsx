'use client';

import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { MapPin, Phone, Navigation, ArrowLeft } from 'lucide-react';


// ...existing imports and types...

interface CompanyListingPageProps {
  testingType?: 'satellite' | 'field' | 'drone-lab';
  selectedLand?: any;
  onBack: () => void;
  onBookService?: (companyId: string, packageId?: string) => void;
  onNavigateToHealthCard?: () => void;
  labVendors?: any[];
  loadingLabVendors?: boolean;
  labVendorsError?: string | null;
  iotVendors?: any[];
  loadingVendors?: boolean;
  vendorsError?: string | null;
  searchDistance?: number;
  deviceType?: string;
  plotId?: string;
}

const CompanyListingPage = (props: CompanyListingPageProps) => {
  const {
    testingType,
    selectedLand,
    onBack,
    onBookService,
    labVendors = [],
    loadingLabVendors = false,
    labVendorsError = null,
    iotVendors = [],
    loadingVendors = false,
    vendorsError = null,
    searchDistance = 100,
  } = props;

  // Get the relevant vendors based on testing type
  const vendors = testingType === 'drone-lab' ? labVendors : iotVendors;
  const isLoading = testingType === 'drone-lab' ? loadingLabVendors : loadingVendors;
  const error = testingType === 'drone-lab' ? labVendorsError : vendorsError;

  return (
    <div className="relative min-h-screen bg-white">
      {/* Top Navigation Bar */}
      <div className="flex items-center gap-4 p-4 border-b border-gray-100 bg-gradient-to-r from-primary/5 to-accent/5 sticky top-0 z-20">
        <Button variant="outline" onClick={onBack} className="flex items-center gap-2">
          <ArrowLeft className="w-5 h-5" />
          <span className="font-semibold">Back</span>
        </Button>
        <h2 className="text-xl font-bold text-primary">Company & Lab Listing</h2>
        {selectedLand && (
          <Badge variant="outline" className="ml-auto">
            {selectedLand.plot_name || selectedLand.survey_no || 'Selected Plot'}
          </Badge>
        )}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">Searching for vendors...</h3>
          <p className="text-base text-muted-foreground">
            Looking for labs within {searchDistance} KM of your location
          </p>
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <span className="text-3xl">⚠️</span>
          </div>
          <h3 className="text-2xl font-bold text-red-600 mb-2">Error Loading Vendors</h3>
          <p className="text-base text-gray-600 mb-4 text-center max-w-md">{error}</p>
          <Button variant="outline" onClick={onBack} className="mt-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back & Try Again
          </Button>
        </div>
      )}

      {/* No Vendors State */}
      {!isLoading && !error && vendors.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
            <span className="text-3xl">🔍</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-700 mb-2">No vendors found</h3>
          <p className="text-base text-muted-foreground mb-2">
            No {testingType === 'drone-lab' ? 'labs' : 'vendors'} found within {searchDistance} KM of your location.
          </p>
          <p className="text-sm text-gray-500 mb-4">
            Try adjusting your search criteria or check back later.
          </p>
          
          {/* Troubleshooting Tips */}
          <div className="max-w-2xl w-full bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
            <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
              <span>💡</span> Troubleshooting Tips
            </h4>
            <ul className="space-y-2 text-sm text-blue-800">
              <li className="flex gap-2">
                <span>1.</span>
                <span><strong>Increase search radius:</strong> Go back and try a larger distance (e.g., 150-200 KM)</span>
              </li>
              <li className="flex gap-2">
                <span>2.</span>
                <span><strong>Check plot location:</strong> Verify your plot has accurate GPS coordinates in Land Mapping</span>
              </li>
              <li className="flex gap-2">
                <span>3.</span>
                <span><strong>Check console logs:</strong> Open browser DevTools (F12) to see detailed error messages</span>
              </li>
              <li className="flex gap-2">
                <span>4.</span>
                <span><strong>Contact support:</strong> If the issue persists, our team can help add vendors in your area</span>
              </li>
            </ul>
          </div>
          
          <Button variant="outline" onClick={onBack} className="mt-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back & Adjust Search
          </Button>
        </div>
      )}

      {/* Lab Vendors Grid */}
      {!isLoading && !error && vendors.length > 0 && (
        <div className="p-6">
          <div className="mb-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              Found {vendors.length} {testingType === 'drone-lab' ? 'Lab' : 'Vendor'}
              {vendors.length !== 1 ? 's' : ''} Near You
            </h3>
            <p className="text-sm text-gray-600">
              Showing results within {searchDistance} KM of your selected plot
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {vendors.map((vendor: any, index: number) => (
              <Card key={vendor.lab_name || vendor.vendor_name || index} className="agri-card hover:shadow-xl transition-all duration-300 border-l-4 border-l-orange-500">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg font-bold text-gray-800 mb-1">
                        {vendor.lab_name || vendor.vendor_name || `Vendor ${index + 1}`}
                      </CardTitle>
                      {vendor.rank && (
                        <Badge variant="secondary" className="mt-1">
                          Rank #{vendor.rank}
                        </Badge>
                      )}
                    </div>
                    {vendor.straight_line_distance_km && (
                      <Badge variant="outline" className="ml-2">
                        {vendor.straight_line_distance_km.toFixed(1)} KM
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-3">
                  {/* Address */}
                  {vendor.address && (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-gray-500 mt-0.5" />
                      <p className="text-sm text-gray-600 flex-1">{vendor.address}</p>
                    </div>
                  )}
                  
                  {/* Contact Info */}
                  {vendor.contact_info?.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-gray-500" />
                      <p className="text-sm text-gray-600">{vendor.contact_info.phone}</p>
                    </div>
                  )}
                  
                  {/* Action Buttons */}
                  <div className="flex gap-2 mt-4">
                    {vendor.location_link && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => window.open(vendor.location_link, '_blank')}
                      >
                        <Navigation className="w-4 h-4 mr-1" />
                        Navigate
                      </Button>
                    )}
                    <Button
                      size="sm"
                      className="flex-1 bg-primary text-white"
                      onClick={() => onBookService && onBookService(vendor.lab_name || vendor.vendor_name || `vendor-${index}`)}
                    >
                      Book Service
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyListingPage;