export enum AttendanceMethod {
  APP = '전자출결(앱)',
  DIRECT = '직접호명',
  MIXED = '복합',
  ONLINE = '온라인'
}

export enum CourseCategory {
  LIBERAL_ARTS = '교양',
  LIBERAL_ARTS_REQUIRED = '교양필수',
  GENERAL_SELECTION = '일반선택',
  MAJOR = '전공',
  ONLINE = '인터넷강의',
  K_MOOC = 'K-MOOC'
}

export interface Review {
  id: string;
  courseId: string;
  rating: number; // 1-5
  content: string;
  author: string;
  date: string;
  hasTeamProject: boolean;
  assignmentLoad: 'NONE' | 'LIGHT' | 'HEAVY';
}

export interface Course {
  id: string;
  code: string;
  name: string;
  professor: string;
  category: CourseCategory;
  isPnP: boolean; // Pass/Non-Pass
  hasTeamProject: boolean;
  attendanceMethod: AttendanceMethod;
  assignmentLoad: 'NONE' | 'LIGHT' | 'HEAVY';
  averageRating: number;
  reviewCount: number;
  description: string;
}

export interface FilterState {
  keyword: string;
  category: CourseCategory | 'ALL' | 'PNP';
  isPnP: boolean | null;
  noTeamProject: boolean;
  minRating: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}