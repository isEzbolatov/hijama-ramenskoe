export interface PublicService {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
}

export interface PrepTopic {
  id: string;
  question: string;
  answer: string;
}

export interface PublicMaster {
  slug: string;
  displayName: string;
  city: string;
  addressNote: string;
  prepAssistantEnabled: boolean;
  prepTopics: PrepTopic[];
  disclaimerText: string;
  services: PublicService[];
}

export interface SelectedSlot {
  startAtIso: string;
  dateLabel: string;
  timeLabel: string;
}

export interface SlotsApiResponse {
  timezone: string;
  serviceDurationMinutes: number;
  days: Array<{
    date: string;
    isoDayOfWeek: number;
    label: string;
    shortLabel: string;
    slots: Array<{
      startAtIso: string;
      timeLabel: string;
    }>;
  }>;
}
