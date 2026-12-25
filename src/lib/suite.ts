/** True when SmartFit runs as the nutrition section of the workout app (same site, same account). */
export const SUITE = import.meta.env.VITE_SUITE === '1'
/** The workout app is one folder up. */
export const WORKOUT_URL = '../'
/** Supabase session key shared with the workout app, so one sign-in covers both. */
export const SESSION_KEY = 'wsb'
