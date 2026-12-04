// Scoresheet scanning is not part of the MVP: games are added by hand.
// The scanner stays visible as "Coming soon" wherever it would appear.
// Set to true when the Rust scanning service is live; every entry point
// (Home, the floating button, game pages) follows this flag.
export const SCANNING_AVAILABLE = false;

export const SCANNING_COMING_SOON = 'Scanning scoresheets is coming soon.';
