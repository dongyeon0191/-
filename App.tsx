import React, { useState, useMemo, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  Course, 
  CourseCategory, 
  Review, 
  FilterState, 
  ChatMessage,
  AttendanceMethod
} from './types';
import { MOCK_COURSES, MOCK_REVIEWS } from './data';

// --- Icons ---
const SearchIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>;
const StarIcon: React.FC<{ filled: boolean }> = ({ filled }) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={filled ? "text-yellow-400" : "text-gray-300"}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>;
const FilterIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>;
const ChatIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>;
const HomeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>;
const PenIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>;
const SendIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>;
const CloseIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
const HeartIcon: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${filled ? "text-red-500" : "text-gray-300"} transition-colors duration-200`}>
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
  </svg>
);
const ShoppingBagIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
);

// --- Components ---

function Badge({ children, color = 'blue' }: { children?: React.ReactNode, color?: 'blue' | 'green' | 'red' | 'gray' | 'yellow' }) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-800',
    green: 'bg-green-100 text-green-800',
    red: 'bg-red-100 text-red-800',
    gray: 'bg-gray-100 text-gray-800',
    yellow: 'bg-yellow-100 text-yellow-800'
  };
  return <span className={`px-2 py-0.5 rounded text-xs font-medium ${colorClasses[color]}`}>{children}</span>;
}

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'chat' | 'cart' | 'write'>('home');
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  
  // Cart State (Persisted)
  const [cart, setCart] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('honeyClass_cart');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('honeyClass_cart', JSON.stringify(cart));
  }, [cart]);

  const toggleCart = (e: React.MouseEvent, courseId: string) => {
    e.stopPropagation(); // Prevent opening detail view
    setCart(prev => 
      prev.includes(courseId) 
        ? prev.filter(id => id !== courseId) 
        : [...prev, courseId]
    );
  };

  // Filter State
  const [filters, setFilters] = useState<FilterState>({
    keyword: '',
    category: 'ALL',
    isPnP: null,
    noTeamProject: false,
    minRating: 0
  });

  // Chat State
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: '안녕하세요! 영남대학교 수강신청 도우미 AI입니다. 🎓\n"인강 꿀강 찾아줘" 또는 "패논패 과목 알려줘" 처럼 물어보세요!',
      timestamp: Date.now()
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Review Summary State
  const [summary, setSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, activeTab]);

  // Derived State: Filtered Courses
  const filteredCourses = useMemo(() => {
    return MOCK_COURSES.filter(course => {
      if (filters.keyword && !course.name.includes(filters.keyword) && !course.professor.includes(filters.keyword)) return false;
      if (filters.category !== 'ALL') {
        if (filters.category === 'PNP') {
          if (!course.isPnP) return false;
        } else if (course.category !== filters.category) return false;
      }
      if (filters.isPnP === true && !course.isPnP) return false;
      if (filters.noTeamProject && course.hasTeamProject) return false;
      if (course.averageRating < filters.minRating) return false;
      return true;
    });
  }, [filters]);

  // --- Handlers ---

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: chatInput,
      timestamp: Date.now()
    };

    setChatHistory(prev => [...prev, userMsg]);
    setChatInput('');
    setIsTyping(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      // Add cart context to system instruction
      const cartContext = cart.length > 0 
        ? `현재 사용자의 강의 바구니에 담긴 강의 ID: ${cart.join(', ')}`
        : '현재 강의 바구니가 비어있습니다.';

      const systemInstruction = `
        당신은 영남대학교 학생들의 수강신청을 돕는 '영대 꿀강 판독기' AI 조교입니다.
        ${cartContext}
        
        다음은 현재 개설된 영남대학교 강의 목록 데이터의 일부입니다:
        ${JSON.stringify(MOCK_COURSES.slice(0, 100))}
        
        학생의 질문에 대해 위 데이터를 기반으로 가장 적합한 강의를 추천해주세요.
        - 영남대 학우들이 주로 찾는 '꿀강' 정보를 바탕으로 친근하게 답변하세요.
        - '인강(인터넷강의)'은 출석 부담이 없어 인기가 많습니다.
        - '패논패(P/NP)' 과목은 학점 부담이 적어 인기가 많습니다.
        - 강의명, 교수님, 그리고 추천 이유를 명확하게 설명해주세요.
        - 말투는 "해요체"를 사용하고, 선배가 후배에게 알려주듯이 친절하게 대답해주세요.
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          ...chatHistory.map(msg => ({
            role: msg.role,
            parts: [{ text: msg.text }]
          })),
          { role: 'user', parts: [{ text: userMsg.text }] }
        ],
        config: {
          systemInstruction,
        }
      });

      const modelMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: response.text || "죄송합니다. 답변을 생성하는 중 문제가 발생했습니다.",
        timestamp: Date.now()
      };
      setChatHistory(prev => [...prev, modelMsg]);
    } catch (error) {
      console.error("Chat error:", error);
      setChatHistory(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: "오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
        timestamp: Date.now()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const generateReviewSummary = async (courseId: string) => {
    setIsSummarizing(true);
    setSummary(null);
    try {
      const reviews = MOCK_REVIEWS.filter(r => r.courseId === courseId);
      const course = MOCK_COURSES.find(c => c.id === courseId);
      
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `
        다음은 '${course?.name}' 강의에 대한 정보입니다.
        카테고리: ${course?.category}
        교수님: ${course?.professor}
        특징: ${course?.description}

        ${reviews.length > 0 ? `학생 리뷰: ${JSON.stringify(reviews)}` : '아직 등록된 리뷰가 없습니다. 강의 특징을 바탕으로 예상되는 장단점을 설명해주세요.'}
        
        이 정보를 바탕으로 다음 형식으로 요약해주세요:
        1. 한 줄 총평 (임팩트 있게)
        2. 예상되는 장점 3개
        3. 주의할 점 3개
        4. 팀플/과제 난이도 분석
        
        영남대 학생이 보는 것이므로, 학우들에게 말하듯이 친근하게 작성해주세요.
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });

      setSummary(response.text || "요약을 생성할 수 없습니다.");
    } catch (error) {
      console.error("Summary error:", error);
      setSummary("요약 생성 중 오류가 발생했습니다.");
    } finally {
      setIsSummarizing(false);
    }
  };

  // --- Views ---

  const renderHome = () => (
    <div className="pb-24">
      {/* Header */}
      <div className="bg-honey-400 p-6 rounded-b-3xl shadow-lg mb-6">
        <h1 className="text-2xl font-bold text-white mb-2">영남대 꿀강 찾기 🍯</h1>
        <p className="text-honey-50 text-sm mb-4">AI가 분석한 강의평으로 실패 없는 수강신청</p>
        
        {/* Search Bar */}
        <div className="relative">
          <input 
            type="text" 
            placeholder="강의명, 교수님 검색..." 
            className="w-full pl-10 pr-4 py-3 rounded-xl border-none shadow-md focus:ring-2 focus:ring-honey-300 outline-none"
            value={filters.keyword}
            onChange={(e) => setFilters(prev => ({ ...prev, keyword: e.target.value }))}
          />
          <div className="absolute left-3 top-3.5 text-gray-400">
            <SearchIcon />
          </div>
        </div>
      </div>

      <div className="px-4">
        {/* Filter Chips */}
        <div className="flex flex-wrap gap-2 mb-6 overflow-x-auto pb-2 scrollbar-hide">
          <button 
            onClick={() => setFilters(prev => ({ ...prev, category: 'ALL' }))}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${filters.category === 'ALL' ? 'bg-honey-500 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            전체
          </button>
          <button 
            onClick={() => setFilters(prev => ({ ...prev, category: CourseCategory.LIBERAL_ARTS_REQUIRED }))}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${filters.category === CourseCategory.LIBERAL_ARTS_REQUIRED ? 'bg-honey-500 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            교양필수
          </button>
          <button 
            onClick={() => setFilters(prev => ({ ...prev, category: CourseCategory.GENERAL_SELECTION }))}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${filters.category === CourseCategory.GENERAL_SELECTION ? 'bg-honey-500 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            일반선택
          </button>
          <button 
            onClick={() => setFilters(prev => ({ ...prev, noTeamProject: !prev.noTeamProject }))}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap flex items-center gap-1 ${filters.noTeamProject ? 'bg-honey-500 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            {filters.noTeamProject && <span>✓</span>} 팀플없음
          </button>
        </div>

        {/* Course List */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-gray-800">개설 강좌 ({filteredCourses.length})</h2>
          {filteredCourses.slice(0, 50).map(course => ( // Rendering limit for performance on huge list
            <div 
              key={course.id} 
              onClick={() => {
                setSelectedCourse(course);
                setSummary(null); // Reset summary
              }}
              className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 active:scale-[0.98] transition-transform cursor-pointer relative"
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <div className="flex gap-2 mb-1">
                    <Badge color="yellow">{course.category}</Badge>
                    {course.isPnP && <Badge color="green">P/NP</Badge>}
                    {!course.hasTeamProject && <Badge color="blue">팀플X</Badge>}
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">{course.name}</h3>
                  <p className="text-gray-500 text-sm">{course.professor} 교수님</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <button 
                    onClick={(e) => toggleCart(e, course.id)}
                    className="p-1.5 -mr-1 hover:bg-gray-50 rounded-full transition-colors z-10"
                  >
                    <HeartIcon filled={cart.includes(course.id)} />
                  </button>
                  <div className="flex items-center gap-1 text-honey-500 font-bold text-lg">
                    <StarIcon filled={true} />
                    <span>{course.averageRating}</span>
                  </div>
                </div>
              </div>
              <p className="text-gray-600 text-sm line-clamp-2">{course.description}</p>
            </div>
          ))}
          {filteredCourses.length > 50 && (
            <div className="text-center py-4 text-gray-400 text-sm">
              ...외 {filteredCourses.length - 50}개의 강의가 더 있습니다. 검색을 이용해주세요!
            </div>
          )}
          {filteredCourses.length === 0 && (
            <div className="text-center py-10 text-gray-400">
              조건에 맞는 꿀강이 없어요 🥲
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderCart = () => {
    const cartCourses = MOCK_COURSES.filter(c => cart.includes(c.id));
    
    return (
      <div className="pb-24">
        <div className="bg-white p-6 border-b mb-4 sticky top-0 z-10">
          <h2 className="text-2xl font-bold mb-2">나의 강의 바구니 🛒</h2>
          <p className="text-gray-500 text-sm">관심 있는 강의를 모아두고 비교해보세요.</p>
          <div className="mt-4 flex gap-4 text-sm text-gray-600">
             <span>담은 강좌: <strong className="text-honey-600">{cartCourses.length}</strong>개</span>
          </div>
        </div>
        
        <div className="px-4 space-y-4 pt-2">
          {cartCourses.map(course => (
            <div 
              key={course.id} 
              onClick={() => {
                setSelectedCourse(course);
                setSummary(null);
              }}
              className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 active:scale-[0.98] transition-transform cursor-pointer relative"
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <div className="flex gap-2 mb-1">
                    <Badge color="yellow">{course.category}</Badge>
                    {course.isPnP && <Badge color="green">P/NP</Badge>}
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">{course.name}</h3>
                  <p className="text-gray-500 text-sm">{course.professor} 교수님</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <button 
                    onClick={(e) => toggleCart(e, course.id)}
                    className="p-1.5 -mr-1 hover:bg-gray-50 rounded-full transition-colors z-10"
                  >
                    <HeartIcon filled={true} />
                  </button>
                  <div className="flex items-center gap-1 text-honey-500 font-bold text-lg">
                    <StarIcon filled={true} />
                    <span>{course.averageRating}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          {cartCourses.length === 0 && (
            <div className="text-center py-20 text-gray-400">
              <div className="mb-4 flex justify-center text-gray-300">
                <ShoppingBagIcon />
              </div>
              강의 바구니가 비어있습니다.<br/>
              듣고 싶은 꿀강을 담아보세요!
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderDetail = () => {
    if (!selectedCourse) return null;
    const reviews = MOCK_REVIEWS.filter(r => r.courseId === selectedCourse.id);
    const isSaved = cart.includes(selectedCourse.id);

    return (
      <div className="bg-white min-h-screen pb-24 absolute top-0 left-0 w-full z-20">
        <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <button onClick={() => setSelectedCourse(null)} className="p-2 -ml-2 hover:bg-gray-100 rounded-full">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
            </button>
            <h2 className="text-lg font-bold truncate">{selectedCourse.name}</h2>
          </div>
          <button 
            onClick={(e) => toggleCart(e, selectedCourse.id)}
            className="p-2 hover:bg-gray-50 rounded-full"
          >
            <HeartIcon filled={isSaved} />
          </button>
        </div>

        <div className="p-5">
          {/* Header Info */}
          <div className="mb-6">
            <span className="text-gray-500 text-sm">{selectedCourse.code}</span>
            <div className="flex justify-between items-start">
              <h1 className="text-2xl font-bold text-gray-900 mb-1">{selectedCourse.name}</h1>
            </div>
            <p className="text-lg text-gray-600 mb-3">{selectedCourse.professor} 교수님</p>
            
            <div className="flex flex-wrap gap-2 mb-4">
              <Badge color="yellow">{selectedCourse.category}</Badge>
              <Badge color={selectedCourse.isPnP ? 'green' : 'gray'}>{selectedCourse.isPnP ? '패스/논패스' : '학점제'}</Badge>
              <Badge color={selectedCourse.hasTeamProject ? 'red' : 'blue'}>{selectedCourse.hasTeamProject ? '팀프로젝트 있음' : '팀프로젝트 없음'}</Badge>
              <Badge color="gray">{selectedCourse.attendanceMethod}</Badge>
            </div>

            <div className="flex items-center gap-2 mb-2">
              <div className="flex text-honey-500">
                {[1,2,3,4,5].map(s => <StarIcon key={s} filled={s <= Math.round(selectedCourse.averageRating)} />)}
              </div>
              <span className="font-bold text-xl">{selectedCourse.averageRating}</span>
              <span className="text-gray-400">({selectedCourse.reviewCount}명 참여)</span>
            </div>
          </div>

          {/* AI Summary Section */}
          <div className="bg-honey-50 border border-honey-100 rounded-2xl p-5 mb-8">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold text-honey-700 flex items-center gap-2">
                ✨ AI 강의평 요약
              </h3>
              {!summary && !isSummarizing && (
                <button 
                  onClick={() => generateReviewSummary(selectedCourse.id)}
                  className="text-xs bg-honey-500 text-white px-3 py-1.5 rounded-full font-medium shadow-sm hover:bg-honey-600 transition"
                >
                  요약 생성하기
                </button>
              )}
            </div>
            
            {isSummarizing ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-4 bg-honey-200 rounded w-3/4"></div>
                <div className="h-4 bg-honey-200 rounded w-1/2"></div>
                <div className="h-4 bg-honey-200 rounded w-5/6"></div>
              </div>
            ) : summary ? (
              <div className="text-sm text-gray-800 whitespace-pre-line leading-relaxed">
                {summary}
              </div>
            ) : (
              <p className="text-sm text-gray-500">버튼을 눌러 AI가 분석한 핵심 요약을 확인해보세요!</p>
            )}
          </div>

          {/* Review List */}
          <h3 className="font-bold text-gray-900 text-lg mb-4">수강생 후기</h3>
          <div className="space-y-4">
            {reviews.map(review => (
              <div key={review.id} className="border-b border-gray-100 pb-4 last:border-0">
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">{review.author}</span>
                    <span className="text-xs text-gray-400">{review.date}</span>
                  </div>
                  <div className="flex text-yellow-400 text-xs">
                    {[1,2,3,4,5].map(s => <StarIcon key={s} filled={s <= review.rating} />)}
                  </div>
                </div>
                <p className="text-gray-600 text-sm mb-2">{review.content}</p>
                <div className="flex gap-2">
                  <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600">
                    과제: {review.assignmentLoad === 'NONE' ? '없음' : review.assignmentLoad === 'LIGHT' ? '보통' : '많음'}
                  </span>
                  {review.hasTeamProject && <span className="text-xs bg-red-50 text-red-600 px-2 py-1 rounded">팀플있음</span>}
                </div>
              </div>
            ))}
            {reviews.length === 0 && <p className="text-gray-400 text-center py-4">아직 등록된 리뷰가 없습니다.</p>}
          </div>
        </div>
      </div>
    );
  }

  const renderChat = () => (
    <div className="flex flex-col h-screen pb-20 bg-gray-50">
      <div className="bg-white p-4 shadow-sm border-b sticky top-0 z-10">
        <h2 className="text-lg font-bold flex items-center gap-2">
          🤖 AI 꿀강 조교
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {chatHistory.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div 
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-honey-500 text-white rounded-br-none' 
                  : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
             <div className="bg-white border border-gray-200 px-4 py-3 rounded-2xl rounded-bl-none shadow-sm">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.4s'}}></div>
                </div>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-white border-t">
        <form onSubmit={handleChatSubmit} className="flex gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="예: 교양필수 중에 학점 잘 주는 거 추천해줘"
            className="flex-1 px-4 py-3 rounded-xl bg-gray-100 focus:bg-white focus:ring-2 focus:ring-honey-300 outline-none transition"
            disabled={isTyping}
          />
          <button 
            type="submit" 
            disabled={isTyping || !chatInput.trim()}
            className="bg-honey-500 text-white p-3 rounded-xl hover:bg-honey-600 disabled:opacity-50 transition shadow-sm"
          >
            <SendIcon />
          </button>
        </form>
      </div>
    </div>
  );

  const renderWrite = () => (
    <div className="p-5 pb-24">
      <h2 className="text-2xl font-bold mb-6">강의평 작성하기 📝</h2>
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 text-center">
        <p className="text-gray-500 mb-4">현재 준비 중인 기능입니다.</p>
        <p className="text-sm text-gray-400">실제 서비스에서는<br/>학우들을 위한 꿀팁을 공유할 수 있어요!</p>
      </div>
    </div>
  );

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 relative shadow-2xl overflow-hidden">
      {/* Content Area */}
      {activeTab === 'home' && renderHome()}
      {activeTab === 'chat' && renderChat()}
      {activeTab === 'cart' && renderCart()}
      {activeTab === 'write' && renderWrite()}

      {/* Course Detail Modal */}
      {selectedCourse && renderDetail()}

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 flex justify-around items-center py-3 pb-safe z-30 max-w-md mx-auto right-0">
        <button 
          onClick={() => { setActiveTab('home'); setSelectedCourse(null); }}
          className={`flex flex-col items-center gap-1 ${activeTab === 'home' ? 'text-honey-600' : 'text-gray-400'}`}
        >
          <HomeIcon />
          <span className="text-[10px] font-medium">꿀강찾기</span>
        </button>
        <button 
          onClick={() => { setActiveTab('chat'); setSelectedCourse(null); }}
          className={`flex flex-col items-center gap-1 ${activeTab === 'chat' ? 'text-honey-600' : 'text-gray-400'}`}
        >
          <ChatIcon />
          <span className="text-[10px] font-medium">AI조교</span>
        </button>
        <button 
          onClick={() => { setActiveTab('cart'); setSelectedCourse(null); }}
          className={`flex flex-col items-center gap-1 ${activeTab === 'cart' ? 'text-honey-600' : 'text-gray-400'}`}
        >
          <div className="relative">
            <ShoppingBagIcon />
            {cart.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] flex items-center justify-center rounded-full">
                {cart.length}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium">강의 바구니</span>
        </button>
        <button 
          onClick={() => { setActiveTab('write'); setSelectedCourse(null); }}
          className={`flex flex-col items-center gap-1 ${activeTab === 'write' ? 'text-honey-600' : 'text-gray-400'}`}
        >
          <PenIcon />
          <span className="text-[10px] font-medium">평가하기</span>
        </button>
      </div>
    </div>
  );
}