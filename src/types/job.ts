export interface SalaryRange {
  min: number;
  max: number;
}

export interface JobSummary {
  id: number;
  title: string;
  company: string;
  city: string;
  workType: string;
  /** Yayın tarihi, "YYYY-MM-DD" biçiminde. */
  postedAt: string;
  salaryRange: SalaryRange | null;
}

export interface JobDetail extends JobSummary {
  description: string;
  requirements: string[];
}

export interface JobsResponse {
  items: JobSummary[];
  page: number;
  pageSize: number;
  totalCount: number;
  hasNext: boolean;
}

export type FavoriteStatus = 'active' | 'closed';

/** Çevrimdışıyken de gösterilebilmesi için ilanın tam kopyasını taşır. */
export interface FavoriteJob extends JobSummary {
  description?: string;
  requirements?: string[];
  /** ISO 8601 zaman damgası. */
  savedAt: string;
  status: FavoriteStatus;
  /** ISO 8601 zaman damgası; henüz kontrol edilmediyse null. */
  lastCheckedAt: string | null;
}
