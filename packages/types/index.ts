// ─────────────────────────────────────────────────────────────
// Primitives
// ─────────────────────────────────────────────────────────────
export type UserRole = "coach" | "client" | "gym";
export type BillingStatus = "good" | "due";

/**
 * Tipos de usuario para futuro multi-tenant.
 * Hoy: athlete (cliente sin plan), gym_member (futuro), coach, gym_admin (futuro).
 */
export type UserType = "athlete" | "gym_member" | "coach" | "gym_admin";

/**
 * Tipos de negocio para futuro multi-tenant.
 * hoy: solo coach individual.
 * futuro: gym (gimnasio con admin), online_platform (plataforma tipo ClassPass).
 */
export type BusinessType = "solo_coach" | "gym" | "online_platform";
export type SessionStatus = "pending" | "in_progress" | "partial" | "completed" | "discarded";
export type ReplaceOpenSession = "close" | "discard";

export interface OpenSessionConflict {
  id: string;
  title: string;
  setsCount: number;
  targetSetsCount: number;
}
export type PlanStatus = "draft" | "published" | "archived";
export type AssignmentStatus = "active" | "paused" | "finished";
export type BlockType = "warmup" | "strength" | "intervals" | "cardio" | "cooldown";
export type IntervalType = "tabata" | "hiit" | "emom" | "amrap";
export type IntervalExerciseStrategy = "repeat_single" | "rotate_per_round" | "rotate_per_set" | "custom";
export type WorkoutSport = "run" | "ride" | "generic";
export type WorkoutStepKind = "warmup" | "work" | "recover" | "cooldown";
export type WorkoutStepTargetType = "hr_zone" | "hr_bpm" | "pace" | "speed" | "rpe" | "free";
export type WorkoutRoleLabel = "primary" | "complementary" | "recovery";
export type WorkoutEffortLabel = "heavy" | "moderate" | "light";
export type WorkoutExecutionLabel = "explosive" | "controlled" | "slow" | "technical";

export interface WorkoutLabelsSummary {
  role: WorkoutRoleLabel | null;
  effort: WorkoutEffortLabel | null;
  execution: WorkoutExecutionLabel | null;
}

export interface WorkoutBlockStepSummary {
  id: string;
  sortOrder: number;
  kind: WorkoutStepKind;
  label: string | null;
  instruction: string | null;
  durationSeconds: number | null;
  distanceMeters: number | null;
  targetType: WorkoutStepTargetType | null;
  targetLabel: string | null;
  targetValueLow: string | null;
  targetValueHigh: string | null;
  targetUnit: string | null;
}

export interface WorkoutBlockSummary {
  id: string;
  type: BlockType;
  label: string | null;
  isExtra: boolean;
  labels: WorkoutLabelsSummary;
  description: string | null;
  sortOrder: number;
  restAfterSeconds: number | null; // rest after completing this block

  // Interval-specific (type = 'intervals')
  intervalType: IntervalType | null;
  prepareSeconds: number | null;
  workSeconds: number | null;
  restSeconds: number | null;
  rounds: number | null;
  setCount: number | null;
  restBetweenSetsSeconds: number | null;
  intervalExerciseStrategy: IntervalExerciseStrategy | null;
  totalDurationSeconds: number | null;
  restBetweenExercisesSeconds: number | null;

  // Cardio-specific (type = 'cardio')
  targetMinutes: number | null;
  targetZone: string | null;

  // Metadata
  exerciseCount: number;
  steps: WorkoutBlockStepSummary[];
}

// ─────────────────────────────────────────────────────────────
// Generic API envelope
// ─────────────────────────────────────────────────────────────
export interface ApiOk<T> {
  ok: true;
  data: T;
}
export interface ApiError {
  ok: false;
  error: string;
  code?: string;
}
export type ApiResponse<T> = ApiOk<T> | ApiError;

// ─────────────────────────────────────────────────────────────
// Auth
// ─────────────────────────────────────────────────────────────
export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: UserRole;
  billingStatus: BillingStatus;
  emailVerified?: boolean;
  assistantBeta?: boolean;
}

export interface AssistantAppSettings {
  hasKey: boolean;
  keyPreview: string | null;
  model: string;
  monthlyBudgetUsd: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  refreshToken?: string;
  refreshTokenExpiresAt?: string;
  user: AuthUser;
  twoFactorRequired?: boolean;
  twoFactorToken?: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  token: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: AuthUser;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name?: string;
  role?: UserRole;
}

// ─────────────────────────────────────────────────────────────
// Exercises
// ─────────────────────────────────────────────────────────────
export interface ExerciseSummary {
  id: string;
  name: string;
  primaryMuscle: string | null;
  equipment: string | null;
  isSystem: boolean;
  thumbnailUrl: string | null;
  source?: string | null;
  sourceId?: string | null;
}

export interface ExerciseTarget {
  sets: number | null;
  reps: string | null;
  durationSeconds: number | null;
  labels: WorkoutLabelsSummary;
  intensityType: string | null;
  intensityTarget: string | null;
  restSeconds: number | null;
  notes: string | null;
  groupNote: string | null;
  groupIsExtra: boolean;
  groupLabels: WorkoutLabelsSummary;
}

// ─────────────────────────────────────────────────────────────
// Sets
// ─────────────────────────────────────────────────────────────
export interface WorkoutSet {
  id: string;
  setNumber: number;
  reps: number | null;
  durationSeconds: number | null;
  weight: string | null;
  rpe: string | null;
  rir: string | null;
  notes: string | null;
}

export interface UpsertSetRequest {
  reps?: string | number | null;
  weight?: string | number | null;
  rpe?: string | number | null;
  rir?: string | number | null;
  notes?: string | null;
}

// ─────────────────────────────────────────────────────────────
// Workout Templates
// ─────────────────────────────────────────────────────────────
export interface WorkoutTemplateSummary {
  id: string;
  title: string;
  description: string | null;
  tags: string[];
  exerciseCount: number;
  updatedAt: string;
}

export interface WorkoutTemplateDetail {
  id: string;
  title: string;
  description: string | null;
  tags: string[];
  type: string;
  sport?: WorkoutSport | null;
  blocks: WorkoutBlockSummary[];
  exercises: Array<{
    id: string;
    sortOrder: number;
    supersetGroup: string | null;
    workoutBlockId: string;
    exercise: { id: string; name: string; primaryMuscle: string | null; equipment: string | null; thumbnailUrl: string | null; youtubeUrl?: string | null; isSystem?: boolean; source?: string | null; sourceId?: string | null };
    targetSets: number | null;
    targetReps: string | null;
    durationSeconds: number | null;
    labels: WorkoutLabelsSummary;
    intensityType: string | null;
    intensityTarget: string | null;
    restSeconds: number | null;
    notes: string | null;
    groupNote: string | null;
    groupIsExtra: boolean;
    groupLabels: WorkoutLabelsSummary;
    alternativesCount?: number;
  }>;
}

// ─────────────────────────────────────────────────────────────
// Sessions
// ─────────────────────────────────────────────────────────────
export interface SessionExercise {
  id: string;
  sortOrder: number;
  supersetGroup: string | null;
  block: WorkoutBlockSummary | null;
  exercise: { id: string; name: string; primaryMuscle: string | null; equipment: string | null; thumbnailUrl: string | null; youtubeUrl?: string | null; source?: string | null; sourceId?: string | null };
  media: { id: string; url: string; mediaType: string }[];
  alternatives: { exerciseId: string; name: string; primaryMuscle: string | null; equipment: string | null }[];
  target: ExerciseTarget | null;
  sets: WorkoutSet[];
}

export type GymEquipmentProfile = "free_weights" | "machines" | "bodyweight" | "cable" | "bands";

export interface ExerciseSwapSuggestion {
  exerciseId: string;
  name: string;
  primaryMuscle: string | null;
  equipment: string | null;
  reason: string;
}

export interface ExerciseSwapSuggestionsResponse {
  gym: GymEquipmentProfile;
  current: { id: string; name: string; equipment: string | null; primaryMuscle: string | null };
  suggestions: ExerciseSwapSuggestion[];
}

export interface SessionDetail {
  id: string;
  status: SessionStatus;
  performedAt: string;
  completedAt: string | null;
  energyRating: number | null;
  sessionNotes: string | null;
  planWeekWorkoutId: string | null;
  progressionNote: string | null;
  workoutTemplate: { id: string; title: string; description: string | null; tags: string[] } | null;
  blocks: WorkoutBlockSummary[];
  exercises: SessionExercise[];
  activities: SessionActivitySummary[];
}

export interface SessionActivitySummary {
  id: string;
  provider: string;
  externalActivityId: string;
  sport: string | null;
  title: string | null;
  startedAt: string;
  elapsedTimeSeconds: number | null;
  movingTimeSeconds: number | null;
  distanceMeters: number | null;
  calories: number | null;
  averageHeartrate: number | null;
  maxHeartrate: number | null;
  averageSpeed: number | null;
  maxSpeed: number | null;
  averageCadence: number | null;
  elevationGainMeters: number | null;
  mapPolyline: string | null;
}

export interface SessionSummary {
  id: string;
  status: SessionStatus;
  performedAt: string;
  completedAt: string | null;
  energyRating: number | null;
  sessionNotes: string | null;
  workoutTemplate: { id: string; title: string; tags: string[] } | null;
  setsCount: number;
  targetSetsCount: number;
}

export interface PatchSessionRequest {
  status?: SessionStatus;
  energyRating?: number | null;
  sessionNotes?: string | null;
  performedAt?: string;
  completedAt?: string | null;
}

export interface ActivitySummary {
  range: { start: string; end: string; days: number };
  activeDaysCount: number;
  activeDays: string[];
  sportMinutesTotal: number;
  sessionsCompleted: number;
  energyAvg: number | null;
  energyScale: 5;
}

export interface MuscleStats {
  range: { start: string; end: string; days: number };
  items: Array<{ muscle: string; sets: number; exercises: number }>;
}

export interface ExerciseAnalyticsSummary {
  id: string;
  name: string;
  primaryMuscle: string | null;
}

export interface ExerciseListSummary {
  range: { start: string; end: string; days: number };
  items: ExerciseAnalyticsSummary[];
}

export interface ExerciseProgressionPoint {
  day: string;
  bestWeight: number;
  bestReps: number;
  bestEst1rm: number;
}

export interface ExerciseProgression {
  range: { start: string; end: string; days: number };
  exercise: ExerciseAnalyticsSummary;
  points: ExerciseProgressionPoint[];
}

// ─────────────────────────────────────────────────────────────
// Progress Analytics
// ─────────────────────────────────────────────────────────────

export interface PersonalRecord {
  id: string;
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
  estimated1rm: number;
  achievedAt: string;
  sessionId: string;
}

export interface MuscleVolumeStats {
  muscle: string;
  sets: number;
  exercises: number;
  trend: "up" | "down" | "stable";
}

export interface WeeklyProgressSummary {
  weekNumber: number;
  totalWorkouts: number;
  totalSets: number;
  totalVolume: number;
  prsCount: number;
  topMuscles: MuscleVolumeStats[];
}

export interface ProgressDashboard {
  recentPRs: PersonalRecord[];
  muscleVolume: MuscleVolumeStats[];
  weeklyProgress: WeeklyProgressSummary[];
  comparisonVsLastWeek: {
    workoutsDelta: number;
    volumeDelta: number;
    prsDelta: number;
  };
}

// ─────────────────────────────────────────────────────────────
// Comments
// ─────────────────────────────────────────────────────────────
export interface Comment {
  id: string;
  text: string;
  createdAt: string;
  author: { id: string; name: string | null; role: UserRole };
}

// ─────────────────────────────────────────────────────────────
// Client — Week
// ─────────────────────────────────────────────────────────────
export interface WeekWorkout {
  pwwId: string;
  workoutTemplateId: string;
  title: string;
  description: string | null;
  tags: string[];
  exerciseCount: number;
  progressionNote: string | null;
  session: {
    id: string;
    status: SessionStatus;
    performedAt: string;
    setsCount?: number;
    targetSetsCount?: number;
  } | null;
}

export interface ClientWeekResponse {
  plan: { id: string; title: string } | null;
  weekNumber: number;
  totalWeeks: number;
  assignmentStatus: AssignmentStatus;
  workouts: WeekWorkout[];
  mediaUrls?: string[];
}

export interface CoachCalendarItem {
  date: string; // YYYY-MM-DD
  client: { id: string; name: string | null; email: string };
  assignment: { id: string; status: AssignmentStatus; plan: { id: string; title: string }; startDate: string | null };
  weekNumber: number | null;
  sortOrder: number | null;
  workout: {
    pwwId: string;
    workoutTemplateId: string;
    title: string;
    tags: string[];
    exerciseCount: number;
    progressionNote: string | null;
  } | null;
  session: { id: string; status: SessionStatus; performedAt: string } | null;
}

export interface CoachCalendarResponse {
  range: { start: string; days: number };
  mode?: "fixed" | "flex";
  items: CoachCalendarItem[];
  weekOverview?: Array<{
    client: { id: string; name: string | null; email: string };
    assignment: { id: string; status: AssignmentStatus; plan: { id: string; title: string }; startDate: string | null };
    weekNumber: number | null;
    workouts: WeekWorkout[];
  }>;
}

// ─────────────────────────────────────────────────────────────
// Coach — Clients
// ─────────────────────────────────────────────────────────────
export interface CoachClientSummary {
  id: string;
  email: string;
  name: string | null;
  assistantBeta?: boolean;
  relationStatus: string;
  assignment: {
    status: AssignmentStatus;
    startDate?: string | null;
    plan: { id: string; title: string; weeksCount: number; periodDays?: number } | null;
  } | null;
  lastSession: { performedAt: string; status: SessionStatus } | null;
}

// ─────────────────────────────────────────────────────────────
// Client — Dashboard (Mi Panel)
// ─────────────────────────────────────────────────────────────
export interface ClientDashboard {
  weekStart: string;
  weekEnd: string;
  weekScore: number;
  weekNumber: number;           // SEM 5
  totalWeeks: number;           // / 8
  previousWeekScore: number | null;  // para trend "+X vs semana anterior"
  workoutsCompleted: number;
  workoutsTarget: number | null;
  // Fuerza / Aeróbico separados
  strengthCompleted: number;
  strengthTarget: number | null;
  cardioCompleted: number;
  cardioTarget: number | null;
  // Promedios
  energyAvg: number | null;
  stepsAvg: number | null;
  sleepMinutesAvg: number | null;
  // Datos diarios para charts (7 días: L, M, M, J, V, S, D)
  dailySteps: (number | null)[];
  dailySleepMinutes: (number | null)[];
  dailyEnergy: (number | null)[];
  dailyWorkouts: number[];
  // Nutrición
  foodGood: number;
  foodRegular: number;
  foodPoor: number;
}

// ─────────────────────────────────────────────────────────────
// Client — Today (Mi Panel: datos del día actual)
// ─────────────────────────────────────────────────────────────
export interface ClientToday {
  date: string;
  steps: number | null;
  sleepMinutes: number | null;
  energyRating: number | null;
  workoutsToday: number;
  healthEntryId: string | null;
  food: Array<{
    id: string;
    loggedAt: string;
    mealType: "breakfast" | "lunch" | "snack" | "dinner" | null;
    quality: "good" | "regular" | "poor" | null;
    text: string | null;
  }>;
}

// ─────────────────────────────────────────────────────────────
// Client — Food Log
// ─────────────────────────────────────────────────────────────
export type MealType = "breakfast" | "lunch" | "snack" | "dinner";
export type FoodQuality = "good" | "regular" | "poor";

export interface FoodLogItem {
  id: string;
  foodItemId: string | null;
  name: string;
  grams: number;
  servingLabel: string | null;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  sortOrder: number;
}

export interface FoodLogEntry {
  id: string;
  loggedAt: string;
  mealType: MealType | null;
  quality: FoodQuality | null;
  macroTags: string[];
  text: string | null;
  photoUrl: string | null;
  source?: string;
  items: FoodLogItem[];
  totals: MacroTotals;
  coachComments?: Array<{
    id: string;
    text: string;
    createdAt: string;
    coach: { id: string; name: string | null };
  }>;
}

export interface CreateFoodLogItemInput {
  foodItemId?: string | null;
  name: string;
  grams: number;
  servingLabel?: string | null;
  kcal?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
}

export interface CreateFoodLogRequest {
  mealType: MealType;
  quality?: FoodQuality;
  macroTags?: string[];
  text?: string;
  items?: CreateFoodLogItemInput[];
}

export type NutritionGoal = "lose" | "maintain" | "gain";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "very" | "extra";
export type BiologicalSex = "male" | "female";

export interface MacroTotals {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface NutritionProfile {
  sex: BiologicalSex | null;
  birthYear: number | null;
  heightCm: number | null;
  activityLevel: ActivityLevel | null;
  weightKg: number | null;
}

export interface NutritionTarget {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  goal: NutritionGoal;
  proteinPerKg: number;
  activityLevel: ActivityLevel | null;
  updatedByRole: "coach" | "client";
  updatedAt: string;
  notes: string | null;
}

export interface CalculateMacrosRequest {
  sex: BiologicalSex;
  ageYears: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: NutritionGoal;
  proteinPerKg?: number;
}

export interface CatalogFoodItem {
  id: string;
  name: string;
  category: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  servingLabel: string | null;
  servingGrams: number | null;
  source: string;
  barcode: string | null;
}

export interface NutritionToday {
  profile: NutritionProfile;
  target: NutritionTarget | null;
  consumed: MacroTotals;
  remaining: MacroTotals | null;
  meals: FoodLogEntry[];
}

export interface MealIdeaItem {
  foodItemId: string;
  foodId: string;
  name: string;
  grams: number;
  portionLabel: string;
  servingLabel: string | null;
  servingGrams: number | null;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface MealIdea {
  id: string;
  title: string;
  blurb: string;
  mealType: MealType;
  items: MealIdeaItem[];
  totals: MacroTotals;
}

export interface MealIdeasResponse {
  mealType: MealType;
  remaining: MacroTotals | null;
  done: boolean;
  ideas: MealIdea[];
}

export type SetEffortKind = "warmup" | "filler" | "stimulating" | "failure" | "unknown";

export interface SetEffort {
  kind: SetEffortKind;
  rpe: number | null;
  rir: number | null;
  effectiveReps: number;
  e1rm: number | null;
}

export interface SessionEffortSummary {
  workSets: number;
  classifiedSets: number;
  stimulatingSets: number;
  fillerSets: number;
  failureSets: number;
  warmupSets: number;
  unknownSets: number;
  effectiveReps: number;
  byMuscle: Array<{ muscle: string; stimulatingSets: number; effectiveReps: number }>;
}

export interface WeekEffortSummary {
  sessions: number;
  summary: SessionEffortSummary;
}

// ─────────────────────────────────────────────────────────────
// Coach — Plans
// ─────────────────────────────────────────────────────────────
export interface PlanSummary {
  id: string;
  title: string;
  goal: string | null;
  status: PlanStatus;
  weeksCount: number;
  periodDays: number;
  assignedCount: number;
  updatedAt: string;
}

export interface CreatePlanRequest {
  title: string;
  goal?: string;
  notes?: string;
  weeksCount?: number;
  periodDays?: number;
}

// ─────────────────────────────────────────────────────────────
// Client — Goals & Body Metrics
// ─────────────────────────────────────────────────────────────
export interface HealthGoalItem {
  id: string;
  kind: string;
  targetInt: number | null;
  targetNumber: string | null;
  unit: string;
  period: string;
  startDate: string;
  endDate: string | null;
  shareWithCoach: boolean;
  createdAt: string;
}

export interface GoalsResponse {
  goals: HealthGoalItem[];
  hasCoach: boolean;
}

export interface BodyMetricItem {
  id: string;
  measuredAt: string;
  weightKg: string | null;
  waistCm: string | null;
  chestCm: string | null;
  hipsCm: string | null;
  armCm: string | null;
  thighCm: string | null;
  notes: string | null;
  shareWithCoach: boolean;
}

// ─────────────────────────────────────────────────────────────
// Coach — Daily Log & Coach-specific responses
// ─────────────────────────────────────────────────────────────
export interface CoachDailyLogEntry {
  date: string;
  steps: number | null;
  sleepMinutes: number | null;
  workoutsCompleted: number;
  foodCount: number;
  notes: string | null;
  food: Array<{ id: string; mealType: string | null; quality: string | null; text: string | null }>;
}

export interface CoachDailyLogResponse {
  entries: CoachDailyLogEntry[];
  goalsForColoring: {
    stepsTarget: number;
    sleepTargetMinutes: number;
    shared: boolean;
  };
}

export interface CoachGoalsResponse {
  goals: HealthGoalItem[];
  shared: boolean;
}

// ─────────────────────────────────────────────────────────────
// Health Providers & Sync
// ─────────────────────────────────────────────────────────────
export type HealthProviderId = "garmin" | "google_health" | "strava";

export interface HealthProviderConfig {
  id: HealthProviderId;
  name: string;
  description: string;
  color: string;
  icon: string;
  scopes: string[];
  dataTypes: string[];
}

export interface NormalizedDailyMetrics {
  date: string; // ISO date
  steps?: number;
  distanceMeters?: number;
  calories?: number;
  activeMinutes?: number;
  sleepMinutes?: number;
  deepSleepMinutes?: number;
  lightSleepMinutes?: number;
  remSleepMinutes?: number;
  restingHeartRate?: number;
  avgHeartRate?: number;
  maxHeartRate?: number;
  stress?: number;
  bodyBattery?: number;
  spo2?: number;
  activities?: Array<{
    type: string;
    minutes: number;
    calories?: number;
    distanceMeters?: number;
  }>;
}

export interface ProviderConnectionStatus {
  provider: HealthProviderId;
  isConnected: boolean;
  lastSyncAt: string | null;
  lastSyncStatus: string | null;
  lastError: string | null;
  providerUserId: string | null;
  scope: string[];
}

export interface HealthDashboardData {
  date: string;
  steps: number | null;
  sleepMinutes: number | null;
  activeMinutes: number | null;
  calories: number | null;
  restingHeartRate: number | null;
  stress: number | null;
  source: string | null;
}

// ─────────────────────────────────────────────────────────────
// Notification Settings
// ─────────────────────────────────────────────────────────────
export type NotificationContext = {
  clientUserId?: string;
  clientName?: string;
  sessionId?: string;
  workoutTitle?: string;
  rpe?: number | null;
  daysInactive?: number;
};

export type GlobalSearchKind = "client" | "plan" | "workout" | "exercise";

export interface GlobalSearchHit {
  id: string;
  kind: GlobalSearchKind;
  title: string;
  subtitle: string | null;
  href: string;
}

export interface GlobalSearchResponse {
  clients: GlobalSearchHit[];
  plans: GlobalSearchHit[];
  workouts: GlobalSearchHit[];
  exercises: GlobalSearchHit[];
}

export interface NotificationSettings {
  id: string;
  workoutReminder: boolean;
  reminderTime: string;
  reminderDays: string[];
  inactivityAlert: boolean;
  inactivityDays: number;
  weeklySummary: boolean;
  weeklySummaryDay: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
}

// ─────────────────────────────────────────────────────────────
// Gamification
// ─────────────────────────────────────────────────────────────
export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  lastWorkoutDate: string | null;
  streakActive: boolean;
}

export interface XpStats {
  currentXp: number;
  level: number;
  xpToNextLevel: number;
  progressPercent: number;
  totalXpEarned: number;
  title: string;
}

export interface XpActionResult {
  xpEarned: number;
  newTotal: number;
  newLevel: number;
  leveledUp: boolean;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  category: "steps" | "workouts" | "streak" | "nutrition" | "social" | "special";
  tier: "bronze" | "silver" | "gold" | "platinum";
  icon: string;
  requirement: {
    type: string;
    value: number;
  };
}

export interface UserBadge {
  id: string;
  badgeId: string;
  unlockedAt: string;
  viewed: boolean;
  badge: BadgeDefinition;
}

export type XpSource =
  | "COMPLETE_WORKOUT"
  | "COMPLETE_WORKOUT_WITH_HIGH_ENERGY"
  | "SET_PERSONAL_RECORD"
  | "LOG_FOOD"
  | "LOG_FOOD_STREAK_7"
  | "ACHIEVE_STREAK_7"
  | "ACHIEVE_STREAK_30"
  | "UNLOCK_BADGE"
  | "CONNECT_WEARABLE"
  | "LOG_BODY_METRICS"
  | "SET_HEALTH_GOAL"
  | "COMPLETE_CHALLENGE"
  | "INVITE_FRIEND";

// ─────────────────────────────────────────────────────────────
// Leaderboards
// ─────────────────────────────────────────────────────────────
export type LeaderboardPeriod = "weekly" | "monthly" | "allTime";
export type LeaderboardMetric = "workouts" | "volume" | "xp" | "streak";

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  avatarUrl: string | null;
  value: number;
  isCurrentUser: boolean;
}

export interface LeaderboardResult {
  entries: LeaderboardEntry[];
  currentUserRank: number | null;
  currentUserValue: number | null;
  totalParticipants: number;
}

// ─────────────────────────────────────────────────────────────
// Friends / Social
// ─────────────────────────────────────────────────────────────
export interface FriendProfile {
  userId: string;
  name: string;
  avatarUrl: string | null;
  level: number;
  currentStreak: number;
  isFollowing: boolean;
}

export interface FriendCounts {
  following: number;
  followers: number;
}

// ─────────────────────────────────────────────────────────────
// Challenges
// ─────────────────────────────────────────────────────────────
export interface Challenge {
  id: string;
  type: "30_day" | "weekly_volume" | "coach_challenge" | "community";
  title: string;
  description: string | null;
  targetValue: number;
  unit: string;
  startDate: string;
  endDate: string | null;
  xpReward: number;
  participantCount: number;
  joined: boolean;
  createdBy?: string;
  progress?: ChallengeProgress | null;
}

export interface ChallengeProgress {
  currentValue: number;
  targetValue: number;
  percentComplete: number;
  completed: boolean;
  rank?: number;
}

export interface ChallengeParticipant {
  rank: number;
  userId: string;
  name: string;
  avatarUrl: string | null;
  currentValue: number;
  completedAt: string | null;
}

export interface ChallengeDetail extends Challenge {
  leaderboard: ChallengeParticipant[];
}

// ─────────────────────────────────────────────────────────────
// Nutrition assistant
// ─────────────────────────────────────────────────────────────

export type AssistantCard =
  | {
      kind: "meal";
      title: string;
      approximate: boolean;
      standardPortion?: boolean;
      updated?: boolean;
      items: AssistantFoodLine[];
      totals: AssistantMacroTotals;
    }
  | { kind: "drinks"; items: Array<{ name: string; milliliters: number; kcal: number }> }
  | {
      kind: "options";
      options: Array<{
        title: string;
        items: Array<{ name: string; quantity: number; unit: string; grams: number | null }>;
        totals: AssistantMacroTotals;
      }>;
    }
  | { kind: "supplements"; items: Array<{ id: string; name: string; timeOfDay: string }> };

export interface AssistantFoodLine {
  name: string;
  quantity: number | null;
  unit: string;
  grams: number | null;
  kcal: number;
  proteinG: number;
  carbsG: number | null;
  fatG: number | null;
}

export interface AssistantMacroTotals {
  kcal: number;
  proteinG: number;
  carbsG: number | null;
  fatG: number | null;
}

export interface AssistantChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  inputKind: string;
  createdAt: string;
  cards: AssistantCard[];
  image?: string | null;
}

export interface AssistantDayMeal {
  id: string;
  note: string | null;
  consumedAt: string;
  items: Array<{
    id: string;
    displayName: string;
    quantity: number;
    unit: string;
    grams: number;
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    provenance: string;
  }>;
}

export interface AssistantDayDrink {
  id: string;
  displayName: string;
  quantity: number;
  unit: string;
  milliliters: number;
  kcal: number;
  provenance: string;
}

export interface AssistantDaySupplement {
  id: string;
  name: string;
  timeOfDay: string;
  note: string | null;
  status: string | null;
}

export interface AssistantSupplement {
  id: string;
  name: string;
  timeOfDay: string;
  note: string | null;
  remind: boolean;
}

export interface AssistantDay {
  localDate: string;
  consumed: { kcal: number; proteinG: number; carbsG: number; fatG: number };
  goals: { kcal: number | null; proteinG: number | null; carbsG: number | null; fatG: number | null };
  remaining: { kcal: number | null; proteinG: number | null };
  liquidsMl: number;
  meals: AssistantDayMeal[];
  drinks: AssistantDayDrink[];
  supplements: AssistantDaySupplement[];
}

export interface AssistantNote {
  id: string;
  text: string;
  remindAt: string | null;
  createdAt: string;
}

export interface AssistantPostResponse {
  kind: string;
  text: string;
  userText?: string;
  assistantMode: "openai" | "local";
  day: AssistantDay;
  notes: AssistantNote[];
  cards: AssistantCard[];
  replayed: boolean;
}

export interface AssistantRangeDay {
  localDate: string;
  weekday: string;
  day: number;
  kcal: number;
  proteinG: number;
  milliliters: number;
}

export interface AssistantRange {
  kind: "week" | "month";
  from: string;
  to: string;
  days: AssistantRangeDay[];
  totals: { kcal: number; proteinG: number; milliliters: number };
}
