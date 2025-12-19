"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { MapPin, Satellite, ArrowLeft, Map, AlertCircle } from "lucide-react";

// Dynamically import MapView to avoid SSR issues with Leaflet
const MapView = dynamic(() => import('./MapView'), {
	ssr: false,
	loading: () => (
		<div className="flex items-center justify-center h-96 bg-gray-100 rounded-lg">
			<span className="text-gray-500">Loading map...</span>
		</div>
	)
});

interface Plot {
	id: string;
	plot_name: string;
	area?: string;
	cultivable?: string;
	coordinates?: {
		ne?: string;
		nw?: string;
		se?: string;
		sw?: string;
	};
}

// Authentication helper functions
const getAuthToken = (): string | null => {
	if (typeof window === 'undefined') return null;
	
	// Get tab ID for sessionStorage isolation
	let tabId = sessionStorage.getItem('_agri_tab_id');
	if (!tabId) {
		tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
		sessionStorage.setItem('_agri_tab_id', tabId);
	}
	
	return sessionStorage.getItem(`access_token__${tabId}`) || sessionStorage.getItem('access_token') || sessionStorage.getItem('token');
};

const getAuthHeaders = (): HeadersInit => {
	const token = getAuthToken();
	const headers: HeadersInit = {
		'Content-Type': 'application/json',
	};
	
	if (token) {
		headers['Authorization'] = `Bearer ${token}`;
	}
	
	return headers;
};

const handleAuthError = (response: Response): void => {
	if (response.status === 401 || response.status === 403) {
		console.warn('Authentication failed. Redirecting to login...');
		// Clear invalid tokens from sessionStorage only
		const tabId = sessionStorage.getItem('_agri_tab_id');
		if (tabId) {
			sessionStorage.removeItem(`access_token__${tabId}`);
		}
		sessionStorage.removeItem('access_token');
		sessionStorage.removeItem('token');
		
		// Redirect to login page
		window.location.href = '/auth/login';
	}
};

export default function SatelliteView({ onBackToMapping }: { onBackToMapping?: () => void }) {
	// Authentication state
	const [isAuthenticated, setIsAuthenticated] = useState(false);
	const [authChecking, setAuthChecking] = useState(true);
	
	const [analysisResults, setAnalysisResults] = useState<{ [plotId: string]: any }>({});

	// Track which plots have maps visible
	const [showMap, setShowMap] = useState<{ [plotId: string]: boolean }>({});

	const [plots, setPlots] = useState<Plot[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [coordsLoading, setCoordsLoading] = useState<{ [plotId: string]: boolean }>({});
	const [plotPoints, setPlotPoints] = useState<{ [plotId: string]: Array<{ point: string, latitude: number, longitude: number }> }>({});

	// Check authentication on component mount
	useEffect(() => {
		const checkAuth = () => {
			const token = getAuthToken();
			setIsAuthenticated(!!token);
			setAuthChecking(false);
			
			if (!token) {
				setError('Please login to access satellite view. You will be redirected to login page.');
				setTimeout(() => {
					window.location.href = '/auth/login';
				}, 3000);
			}
		};

		checkAuth();
	}, []);

	// Simplified handler to toggle map display with coordinates fetch
	const handleToggleMap = async (plotId: string) => {
		const token = getAuthToken();
		if (!token) {
			setError('Authentication required. Please login.');
			return;
		}

		const isCurrentlyShowing = showMap[plotId];
		setShowMap(prev => ({ ...prev, [plotId]: !isCurrentlyShowing }));
	};

	// Enhanced plot fetching with better error handling
	useEffect(() => {
		const fetchPlots = async () => {
			if (!isAuthenticated || authChecking) return;
			
			setLoading(true);
			setError(null);
			
			try {
				const token = getAuthToken();
				console.log(`🔍 Fetching plots with token: ${token ? 'Present' : 'Missing'}`);
				
				const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
				const response = await fetch(`${apiUrl}/soil-sense/plots`, {
					method: 'GET',
					headers: getAuthHeaders(),
					credentials: 'include',
				});

				console.log(`📡 Plots API Response Status: ${response.status} ${response.statusText}`);

				if (!response.ok) {
					handleAuthError(response);
					throw new Error(`Failed to fetch plots: ${response.status} ${response.statusText}`);
				}
				
				const data = await response.json();
				console.log('📊 Plots Data:', data);
				
				setPlots(
					(data || []).map((p: any) => ({
						id: p.id,
						plot_name: p.plot_name,
						area: p.extent_area ? String(p.extent_area) : '',
						cultivable: p.cultivable ? String(p.cultivable) : '',
						coordinates: p.coordinates || {},
					}))
				);
			} catch (err: any) {
				console.error('❌ Error fetching plots:', err);
				setError(err.message || 'Error fetching plots');
			} finally {
				setLoading(false);
			}
		};
		
		fetchPlots();
	}, [isAuthenticated, authChecking]);

	// Enhanced coordinate extraction with better auth handling
	const handleViewCoords = async (plotId: string) => {
		const token = getAuthToken();
		if (!token) {
			setError('Authentication required. Please login.');
			return;
		}

		setCoordsLoading((prev) => ({ ...prev, [plotId]: true }));
		const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
		
		let coordsData: any = null;
		try {
			console.log(`🔍 Getting coordinates for plot ${plotId} with token: ${token ? 'Present' : 'Missing'}`);
			
			// Step 1: Try to get coordinates from DB (GET with path param)
			const getRes = await fetch(`${apiUrl}/land-coordinates/coordinates/${plotId}`, {
				method: 'GET',
				headers: getAuthHeaders(),
				credentials: 'include',
			});

			if (getRes.ok) {
				const response = await getRes.json();
				// Handle the API response structure
				if (response.success) {
					coordsData = response.data;
					console.log('✅ Retrieved coordinates from database:', coordsData);
				}
			} else {
				handleAuthError(getRes);
			}

			// Step 2: If not found, extract and save (POST with path param)
			if (!coordsData || (!Array.isArray(coordsData) && (!coordsData.coordinates || coordsData.coordinates.length === 0))) {
				console.log('📡 Extracting coordinates from land survey...');
				const extractRes = await fetch(`${apiUrl}/land-coordinates/extract-coordinates/${plotId}`, {
					method: 'POST',
					headers: getAuthHeaders(),
					credentials: 'include',
				});
				
				if (extractRes.ok) {
					const extractResponse = await extractRes.json();
					if (extractResponse.success && extractResponse.data) {
						coordsData = extractResponse.data;
						console.log('✅ Extracted and stored new coordinates:', coordsData);
					} else {
						// After extraction, fetch again from DB
						const getRes2 = await fetch(`${apiUrl}/land-coordinates/coordinates/${plotId}`, {
							method: 'GET',
							headers: getAuthHeaders(),
							credentials: 'include',
						});
						if (getRes2.ok) {
							const response2 = await getRes2.json();
							if (response2.success) {
								coordsData = response2.data;
								console.log('✅ Retrieved coordinates after extraction:', coordsData);
							}
						} else {
							handleAuthError(getRes2);
						}
					}
				} else {
					handleAuthError(extractRes);
				}
			}

			// Extract coordinates array from the response
			let coords: { point: string; latitude: number; longitude: number }[] = [];
			if (Array.isArray(coordsData)) {
				coords = coordsData;
			} else if (coordsData && Array.isArray(coordsData.coordinates)) {
				coords = coordsData.coordinates;
			} else if (coordsData && coordsData.analysis_result && Array.isArray(coordsData.analysis_result.coordinates)) {
				coords = coordsData.analysis_result.coordinates;
			}

			// Store both coordinates and full analysis result
			setPlotPoints((prev) => ({ ...prev, [plotId]: coords }));
			setAnalysisResults((prev) => ({ ...prev, [plotId]: coordsData }));
			
			console.log(`✅ Loaded ${coords?.length || 0} coordinates for plot ${plotId}`);
			console.log('📊 Analysis result stored:', coordsData?.analysis_result ? 'Yes' : 'No');
		} catch (err) {
			console.error('❌ Error in coordinate extraction:', err);
			setPlotPoints((prev) => ({ ...prev, [plotId]: [] }));
		} finally {
			setCoordsLoading((prev) => ({ ...prev, [plotId]: false }));
		}
	};

	// Show authentication checking state
	if (authChecking) {
		return (
			<div className="min-h-screen flex items-center justify-center">
				<div className="text-center">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
					<p className="text-lg text-muted-foreground">Checking authentication...</p>
				</div>
			</div>
		);
	}

	// Show authentication error
	if (!isAuthenticated) {
		return (
			<div className="min-h-screen flex items-center justify-center">
				<div className="text-center p-8 bg-red-50 border border-red-200 rounded-lg max-w-md">
					<AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
					<h2 className="text-xl font-semibold text-red-800 mb-2">Authentication Required</h2>
					<p className="text-red-600 mb-4">Please login to access the satellite view.</p>
					<Button 
						onClick={() => window.location.href = '/auth/login'}
						className="bg-red-600 hover:bg-red-700"
					>
						Go to Login
					</Button>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen">
			<div className="max-w-7xl mx-auto px-4 py-4">
				{/* Header with Back Button and Auth Info */}
				<div className="mb-4">
					<div className="flex items-center gap-4 mb-3">
						<Button 
							variant="outline" 
							onClick={onBackToMapping}
							className="flex items-center gap-2"
						>
							<ArrowLeft className="w-4 h-4" />
							Back to Land Mapping
						</Button>
						<div className="flex-grow">
							<h1 className="text-2xl font-bold">Satellite View - Land Details</h1>
							<p className="text-muted-foreground text-sm">భూమి ఉపగ్రహ మ్యాపింగ్ మరియు వివరాలు</p>
						</div>
						<div className="text-sm text-green-600 bg-green-50 px-3 py-1 rounded-full">
							🔐 Authenticated
						</div>
					</div>
				</div>

				{/* Loading/Error State */}
				{loading ? (
					<div className="flex justify-center items-center py-12">
						<div className="text-center">
							<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
							<span className="text-lg text-muted-foreground">Loading plots...</span>
						</div>
					</div>
				) : (
					<div className="grid gap-6 md:grid-cols-2 xl:grid-cols-2">
						{plots.length === 0 ? (
							<div className="col-span-full text-center text-muted-foreground py-12">No plots found.</div>
						) : (
							plots.map((plot) => (
								<Card key={plot.id} className="shadow-lg">
									<CardHeader>
										<CardTitle className="flex items-center gap-2">
											<Satellite className="w-5 h-5 text-primary" />
											<span className="truncate">{plot.plot_name}</span>
										</CardTitle>
									</CardHeader>
									<CardContent>
										{/* Plot Information */}
										<div className="mb-4">
											<div className="p-3 bg-primary/10 rounded-lg text-center">
												<p className="text-sm text-muted-foreground">Total Area</p>
												<p className="text-lg font-bold text-primary">{plot.area} acres</p>
											</div>
										</div>

										{/* Control Buttons */}
										<div className="mb-4">
											<h3 className="font-semibold mb-2 text-sm">Plot Controls</h3>
											<div className="flex flex-col gap-2 mb-4">
												<Button 
													variant="secondary" 
													size="sm" 
													onClick={() => handleViewCoords(plot.id)}
													className="flex items-center justify-center gap-1 w-full"
													disabled={coordsLoading[plot.id]}
												>
													{coordsLoading[plot.id] ? (
														<>
															<div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
															Loading...
														</>
													) : (
														<>
															<MapPin className="w-4 h-4" />
															Get Coordinates
														</>
													)}
												</Button>
												
												{/* Display coordinates below Get Coordinates button in 2-column grid */}
												{plotPoints[plot.id] && plotPoints[plot.id].length > 0 && (
													<div className="mb-4 p-4 rounded-lg border border-gray-0">
														<div className="font-semibold text-green-700 mb-3 text-sm flex items-center gap-2">
															<MapPin className="w-4 h-4" />
															📍 Coordinates Found: {plotPoints[plot.id].length} points
														</div>
														
														{/* 2-Column Grid Layout for Coordinates - clean format without boxes */}
														<div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4 max-h-48 overflow-y-auto">
															{plotPoints[plot.id].map((pt, idx) => (
																<div key={pt.point || idx} className="py-1">
																	<div className="text-green-600 font-semibold text-base">
																		{pt.point}: <span className="text-gray-800 font-normal">{pt.latitude.toFixed(6)}, {pt.longitude.toFixed(6)}</span>
																	</div>
																</div>
															))}
														</div>

														{/* Show Map button below coordinates */}
														<div className="pt-2 border-t border-gray-200">
															<Button 
																variant={showMap[plot.id] ? "default" : "outline"}
																size="sm" 
																onClick={() => handleToggleMap(plot.id)}
																className="flex items-center justify-center gap-2 w-full bg-green-600 hover:bg-green-700 text-white"
															>
																<Satellite className="w-4 h-4" />
																{showMap[plot.id] ? 'Hide Satellite Map' : 'Show Satellite Map'}
															</Button>
														</div>
													</div>
												)}

												{/* Satellite Map Display - only shown when "Show Map" is clicked */}
												{showMap[plot.id] && plotPoints[plot.id] && plotPoints[plot.id].length > 0 && (
													<div className="mb-4 w-full overflow-hidden">
														<h4 className="font-semibold mb-3 text-green-700 text-sm flex items-center gap-2">
															<Satellite className="w-4 h-4" />
															🛰️ Satellite Map View - {plot.plot_name}
														</h4>
														<div className="w-full max-w-full">
															<div className="w-full h-[300px] relative overflow-hidden rounded-lg border-2 border-green-200 shadow-lg">
																<MapView 
																	coordinates={plotPoints[plot.id]}
																	plotName={plot.plot_name}
																	area={plot.area}
																	height="300px"
																	analysisResult={analysisResults[plot.id]?.analysis_result || {
																		success: true,
																		total_points: plotPoints[plot.id].length,
																		coordinates: plotPoints[plot.id],
																		connection_pattern: {
																			boundary_sequence: plotPoints[plot.id].map(p => p.point).join('→') + '→' + plotPoints[plot.id][0]?.point,
																			polygon_orientation: "counterclockwise",
																			connections: []
																		},
																		boundary_shape: {
																			shape_type: "polygon",
																			description: `${plotPoints[plot.id].length}-sided polygonal land parcel`
																		},
																		geometric_properties: {
																			centroid: {
																				latitude: plotPoints[plot.id].reduce((sum, pt) => sum + pt.latitude, 0) / plotPoints[plot.id].length,
																				longitude: plotPoints[plot.id].reduce((sum, pt) => sum + pt.longitude, 0) / plotPoints[plot.id].length
																			},
																			area_acres: parseFloat(plot.area || "0"),
																			perimeter_meters: 0
																		}
																	}}
																/>
															</div>
														</div>
													</div>
												)}
											</div>

											{/* Future Features Placeholder */}
											{!showMap[plot.id] && !(plotPoints[plot.id] && plotPoints[plot.id].length > 0) && (
												<div className="mt-4">
													{/* Removed the placeholder text and icon */}
												</div>
											)}
										</div>
									</CardContent>
								</Card>
							))
						)}
					</div>
				)}
			</div>
		</div>
	);
}