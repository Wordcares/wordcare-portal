import type { AppCategory } from "@/lib/types";

/** A question that belongs to one category. Its answer is saved in application_requests.details. */
export type Question = {
  name: string;
  label: string;
  type: "text" | "number" | "month" | "select";
  required?: boolean;
  options?: string[];
  placeholder?: string;
  min?: number;
  max?: number;
};

export type FormDefinition = {
  title: string;
  intro: string;
  serviceLabel: string;
  detailsTitle: string;
  questions: Question[];
};

const LANGUAGE_TESTS = ["Not taken yet", "IELTS", "PTE", "TOEFL", "Duolingo", "Other test", "Not sure if I need one"];

export const FORMS: Record<AppCategory, FormDefinition> = {
  study: {
    title: "Study application",
    intro: "University admission, student visa, foundation and language courses.",
    serviceLabel: "What do you want to study?",
    detailsTitle: "Your education and plans",
    questions: [
      { name: "last_qualification", label: "Last qualification", type: "select", required: true, options: ["Matric / O Level", "Intermediate / A Level", "Diploma", "Bachelor's degree", "Master's degree", "MPhil / PhD"] },
      { name: "grade", label: "Marks, grade or CGPA", type: "text", required: true, placeholder: "e.g. 75% or 3.2 CGPA" },
      { name: "year_completed", label: "Year completed", type: "number", required: true, min: 1960, max: 2100, placeholder: "e.g. 2024" },
      { name: "subject", label: "Subject you want to study", type: "text", required: true, placeholder: "e.g. Computer Science" },
      { name: "intake", label: "When do you want to start?", type: "month" },
      { name: "english_test", label: "English test", type: "select", required: true, options: LANGUAGE_TESTS },
      { name: "english_score", label: "English test score, if taken", type: "text", placeholder: "e.g. IELTS 6.5" },
      { name: "funding", label: "Who will pay for your studies?", type: "select", required: true, options: ["Myself", "Parents or family", "Sponsor", "I need a scholarship", "Not decided"] },
    ],
  },
  visit: {
    title: "Visit visa application",
    intro: "Tourist, family, business, medical and event visits.",
    serviceLabel: "Purpose of your visit",
    detailsTitle: "Your trip",
    questions: [
      { name: "travel_month", label: "When do you want to travel?", type: "month" },
      { name: "length_of_stay", label: "Length of stay", type: "select", required: true, options: ["Up to 1 week", "1 to 2 weeks", "2 to 4 weeks", "1 to 3 months", "More than 3 months"] },
      { name: "travellers", label: "Number of travellers", type: "number", required: true, min: 1, max: 50 },
      { name: "occupation", label: "Your job or business", type: "text", required: true, placeholder: "e.g. Shop owner" },
      { name: "travel_history", label: "Countries you have visited before", type: "text", placeholder: "e.g. UAE, Turkey, or none" },
      { name: "host", label: "Is anyone inviting or sponsoring you?", type: "select", required: true, options: ["No, I will pay for myself", "Family member abroad", "Friend abroad", "Company or event organiser", "Sponsor in my country"] },
    ],
  },
  immigration: {
    title: "Immigration application",
    intro: "Work permits, residence, family reunification and other long-term routes.",
    serviceLabel: "Route you are interested in",
    detailsTitle: "Your profile",
    questions: [
      { name: "age", label: "Your age", type: "number", required: true, min: 18, max: 100 },
      { name: "education", label: "Highest education", type: "select", required: true, options: ["Below Matric", "Matric / O Level", "Intermediate / A Level", "Diploma or trade certificate", "Bachelor's degree", "Master's degree", "MPhil / PhD"] },
      { name: "occupation", label: "Your occupation", type: "text", required: true, placeholder: "e.g. Electrician" },
      { name: "experience_years", label: "Years of work experience", type: "number", required: true, min: 0, max: 70 },
      { name: "language_test", label: "Language test", type: "select", required: true, options: LANGUAGE_TESTS },
      { name: "marital_status", label: "Marital status", type: "select", required: true, options: ["Single", "Married", "Divorced", "Widowed"] },
      { name: "children", label: "Number of children", type: "number", required: true, min: 0, max: 30 },
      { name: "job_offer", label: "Do you have a job offer abroad?", type: "select", required: true, options: ["No", "Yes", "In discussion with an employer"] },
      { name: "relatives_abroad", label: "Close relatives living abroad", type: "text", placeholder: "e.g. Brother in Germany, or none" },
    ],
  },
};

export const PASSPORT_STATUS = {
  yes: "Yes, I have a valid passport",
  applied: "I have applied for one",
  no: "No, not yet",
} as const;

export const OTHER_OPTION = "Other / not sure";
