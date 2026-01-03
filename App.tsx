
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { AppState, Meal, UserPreferences, SearchRecord } from './types';
import { fetchMeals } from './services/geminiService';
import { saveSearchToFirebase, getSearchHistoryFromFirebase } from './services/firebaseService';

const JORDAN_REGIONS: Record<string, string[]> = {
  "عمان": [
    "عبدون", "دابوق", "الشميساني", "تلاع العلي", "خلدا", "الجبيهة", "صويلح", "مرج الحمام", "جبل عمان", 
    "اللويبدة", "وسط البلد", "ماركا", "أبو نصير", "شفا بدران", "البيادر", "طبربور", "سحاب", "الياسمين",
    "حي النزال", "الأشرفية", "الوحدات", "طريق المطار", "ضاحية الرشيد", "أم أذينة", "الرابية", "الصويفية", 
    "الجيزة", "المقابلين", "تلاع العلي الشمالي", "خلدا الشمالي", "الكرسي", "دير غبار", "الرونق",
    "جبل القلعة", "جبل الجوفة", "جبل التاج", "جبل النصر", "النزهة", "المهاجرين", "الهاشمي الشمالي", 
    "الهاشمي الجنوبي", "حي طارق", "ماركا الشمالية", "ماركا الجنوبية", "أبو علندا", "القويسمة", 
    "خربة السوق", "الجويدة", "أم قصير", "اليادودة", "الظهير", "أم السماق", "حي الصحافة", 
    "المدينة الطبية", "شارع مكة", "شارع المدينة المنورة", "ضاحية الأمير حسن", "ضاحية الأمير حمزة", 
    "عين الباشا", "ناعور", "أم البساتين"
  ],
  "الزرقاء": [
    "الزرقاء الجديدة", "الزرقاء القديمة", "الرصيفة", "حي معصوم", "حي الحاووز", "الغويرية", 
    "الهاشمية", "بيرين", "الأزرق", "خو", "دوقرة"
  ],
  "إربد": [
    "إربد المدينة", "الحي الشرقي", "الحي الغربي", "الحي الشمالي", "الحي الجنوبي", "الرمثا", 
    "الطيبة", "الحصن", "بيت رأس", "كفر أسد", "كفر راكب", "كفر الماء", "بني كنانة", "سهل حوران", 
    "النعيمة", "بشرى", "صما", "دير أبي سعيد"
  ],
  "المفرق": [
    "المفرق", "بلعما", "رحاب", "الخالدية", "أم الجمال", "أم القطين", "الزعتري", "منشية بني حسن", 
    "صبحا", "دير الكهف"
  ],
  "البلقاء": [
    "السلط", "الفحيص", "ماحص", "عين الباشا", "دير علا", "الشونة الجنوبية", "الكرامة", "العارضة"
  ],
  "مأدبا": [
    "مادبا", "الفيصلية", "ذيبان", "مليح", "جبل بني حميدة"
  ],
  "جرش": [
    "جرش", "سوف", "برما", "ساكب", "ريمون", "دبين"
  ],
  "عجلون": [
    "عجلون", "عنجرة", "كفرنجة", "راجب", "عبين", "عبلين"
  ],
  "الكرك": [
    "الكرك", "مؤتة", "المزار الجنوبي", "غور الصافي", "الأغوار الجنوبية", "فقوع", "القصر", "عي"
  ],
  "الطفيلة": [
    "الطفيلة", "عيمة", "بصيرا", "الحسا", "القادسية"
  ],
  "معان": [
    "معان", "الشوبك", "الحسينية", "وادي موسى", "البتراء", "الجفر"
  ],
  "العقبة": [
    "العقبة", "العقبة الجنوبية", "العقبة الشمالية", "القويرة", "الديسة"
  ]
};

const App: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<AppState>(AppState.ONBOARDING);
  const [budget, setBudget] = useState<number>(5);
  const [location, setLocation] = useState<UserPreferences['location']>({
    city: 'عمان',
    country: 'الأردن',
    neighborhood: 'عبدون',
    currency: 'JOD'
  });
  const [meals, setMeals] = useState<Meal[]>([]);
  const [history, setHistory] = useState<SearchRecord[]>([]);
  const [favorites, setFavorites] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);

  useEffect(() => {
    loadHistory();
    const savedFavs = localStorage.getItem('bitebudget_favs');
    if (savedFavs) setFavorites(JSON.parse(savedFavs));
  }, []);

  const loadHistory = async () => {
    const data = await getSearchHistoryFromFirebase();
    setHistory(data);
  };

  const getRecommendations = useCallback(async () => {
    setLoading(true);
    setCurrentScreen(AppState.LOADING);
    try {
      const data = await fetchMeals({ budget, location });
      setMeals(data);
      await saveSearchToFirebase({ budget, location, resultsCount: data.length });
      await loadHistory();
      setCurrentScreen(AppState.DISCOVER);
    } catch (err) {
      setCurrentScreen(AppState.DISCOVER);
    } finally {
      setLoading(false);
    }
  }, [budget, location]);

  const toggleFavorite = (meal: Meal) => {
    setFavorites(prev => 
      prev.find(f => f.id === meal.id) ? prev.filter(f => f.id !== meal.id) : [...prev, meal]
    );
  };

  return (
    <div className="min-h-screen max-w-md mx-auto bg-slate-950 flex flex-col relative overflow-hidden text-slate-100 shadow-2xl" dir="rtl">
      {/* Header VIP */}
      <header className="px-6 py-5 flex items-center justify-between border-b border-white/5 bg-slate-950/95 backdrop-blur-2xl z-[60] sticky top-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 gold-gradient rounded-2xl flex items-center justify-center text-white shadow-lg">
            <i className="fas fa-bolt text-sm animate-pulse"></i>
          </div>
          <div>
            <h1 className="text-xl font-black text-amber-500">نخبة اللقمة</h1>
            <span className="text-[8px] text-white/40 font-bold uppercase tracking-widest">VIP Edition Jordan</span>
          </div>
        </div>
        <div className="px-3 py-1.5 bg-white/5 rounded-full border border-white/10 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
          <span className="text-[9px] font-black text-white/60">أردني أصيل 100%</span>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto no-scrollbar relative">
        {currentScreen === AppState.ONBOARDING && (
          <OnboardingView 
            location={location} 
            setLocation={setLocation} 
            regions={JORDAN_REGIONS}
            onNext={() => setCurrentScreen(AppState.DISCOVER)} 
          />
        )}

        {currentScreen === AppState.LOADING && <LoadingSpinner />}

        {(currentScreen === AppState.DISCOVER || currentScreen === AppState.DETAIL) && (
          <div className="p-6 pb-40 animate-fade-in">
            {/* Quick Location Ribbon */}
            <div className="mb-6 bg-slate-900 p-5 rounded-[2rem] border border-amber-500/10 shadow-xl flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 gold-gradient rounded-2xl flex items-center justify-center text-white shadow-lg">
                  <i className="fas fa-location-arrow text-sm"></i>
                </div>
                <div>
                  <p className="text-[8px] font-black text-amber-500/50 uppercase tracking-widest">لقمتك هسا في</p>
                  <p className="text-sm font-black text-white">{location.neighborhood}، {location.city}</p>
                </div>
              </div>
              <button onClick={() => setCurrentScreen(AppState.ONBOARDING)} className="text-[10px] font-black text-amber-500 bg-amber-500/10 px-4 py-2 rounded-xl">تغيير</button>
            </div>

            {/* Budget Experience */}
            <div className="mb-10 p-8 rounded-[3rem] bg-slate-900 border-t-2 border-amber-500/20 shadow-2xl text-center relative overflow-hidden group">
               <h2 className="text-3xl font-black mb-1 italic tracking-tighter">ميزانيتك اليوم</h2>
               <p className="text-white/30 text-[10px] mb-8 font-medium italic">بدنا نطلعلك أحسن عرض بميزانيتك</p>
               
               <div className="flex items-baseline justify-center gap-2 mb-10">
                 <span className="text-8xl font-black text-amber-500 drop-shadow-[0_0_20px_rgba(245,158,11,0.5)]">{budget}</span>
                 <span className="text-xl font-bold text-amber-600/50 uppercase">د.أ</span>
               </div>

               <div className="px-4 mb-10">
                 <input 
                   type="range" min="0.5" max="50" step="0.5"
                   value={budget}
                   onChange={(e) => setBudget(Number(e.target.value))}
                   className="w-full h-3 bg-white/5 rounded-full appearance-none cursor-pointer accent-amber-500"
                 />
                 <div className="flex justify-between mt-3 text-[9px] font-black text-white/20 uppercase tracking-widest">
                    <span>قنوع</span>
                    <span>بدلع حالي</span>
                 </div>
               </div>

               <button 
                 onClick={getRecommendations}
                 className="w-full gold-gradient text-white font-black py-7 rounded-[2.5rem] shadow-2xl active:scale-95 transition-all text-2xl flex items-center justify-center gap-4"
               >
                 <i className="fas fa-search"></i>
                 افرس المنيو
               </button>
            </div>

            {/* Results Grid */}
            {meals.length > 0 && (
              <div className="space-y-8 animate-slide-up">
                <h3 className="font-black text-2xl px-2 italic tracking-tighter border-r-4 border-amber-500 pr-4">لقمات "نخبة" مختارة</h3>
                <div className="grid gap-8">
                  {meals.map((meal) => (
                    <MealCard 
                      key={meal.id} 
                      meal={meal} 
                      isFavorite={favorites.some(f => f.id === meal.id)}
                      onFavorite={() => toggleFavorite(meal)}
                      onClick={() => { setSelectedMeal(meal); setCurrentScreen(AppState.DETAIL); }} 
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {currentScreen === AppState.EXPLORE && <ExploreView onSelectMeal={(m) => { setSelectedMeal(m); setCurrentScreen(AppState.DETAIL); }} favorites={favorites} toggleFavorite={toggleFavorite} />}
        {currentScreen === AppState.HISTORY && <HistoryView history={history} />}
        {currentScreen === AppState.PROFILE && <ProfileView onSwitchLocation={() => setCurrentScreen(AppState.ONBOARDING)} favorites={favorites} onSelectMeal={(m) => { setSelectedMeal(m); setCurrentScreen(AppState.DETAIL); }} toggleFavorite={toggleFavorite} />}
      </main>

      {/* Nav */}
      <footer className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-slate-950/95 backdrop-blur-3xl border-t border-white/5 px-8 py-8 flex justify-between items-center z-50 rounded-t-[3.5rem] shadow-[0_-15px_40px_rgba(0,0,0,0.7)]">
        <NavButton icon="fa-home" label="الرئيسية" active={currentScreen === AppState.DISCOVER || currentScreen === AppState.ONBOARDING} onClick={() => setCurrentScreen(AppState.DISCOVER)} />
        <NavButton icon="fa-compass" label="اكتشف" active={currentScreen === AppState.EXPLORE} onClick={() => setCurrentScreen(AppState.EXPLORE)} />
        <div className="w-16 h-16 gold-gradient rounded-full -mt-16 flex items-center justify-center shadow-2xl border-[6px] border-slate-950 active:scale-90 transition-transform cursor-pointer" onClick={() => setCurrentScreen(AppState.DISCOVER)}>
          <i className="fas fa-search text-white text-2xl"></i>
        </div>
        <NavButton icon="fa-history" label="السجل" active={currentScreen === AppState.HISTORY} onClick={() => setCurrentScreen(AppState.HISTORY)} />
        <NavButton icon="fa-user-circle" label="حسابي" active={currentScreen === AppState.PROFILE} onClick={() => setCurrentScreen(AppState.PROFILE)} />
      </footer>
    </div>
  );
};

/* --- Onboarding View - Manual Selection Only --- */

const OnboardingView: React.FC<{
  location: UserPreferences['location'],
  setLocation: React.Dispatch<React.SetStateAction<UserPreferences['location']>>,
  regions: Record<string, string[]>,
  onNext: () => void
}> = ({ location, setLocation, regions, onNext }) => {
  const [isCityOpen, setIsCityOpen] = useState(false);
  const [isAreaOpen, setIsAreaOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const cities = Object.keys(regions);
  const neighborhoods = regions[location.city] || [];
  const filteredNeighborhoods = neighborhoods.filter(n => n.includes(searchQuery));

  return (
    <div className="p-8 h-full flex flex-col items-center justify-center text-center animate-fade-in bg-slate-950 min-h-screen">
      <div className="w-24 h-24 gold-gradient rounded-[2.5rem] flex items-center justify-center mb-8 shadow-2xl rotate-6 animate-slide-up">
        <i className="fas fa-location-dot text-4xl text-white"></i>
      </div>

      <h2 className="text-4xl font-black mb-4 tracking-tighter italic leading-tight">وين لقمة <br/><span className="text-amber-500">النخبة</span> اليوم؟</h2>
      <p className="text-white/30 mb-12 text-sm px-6 font-medium italic">اختر موقعك بدقة من القائمة لتجربة أردنية أصلية.</p>

      {/* Manual Selectors */}
      <div className="w-full space-y-5 mb-14">
        <button onClick={() => setIsCityOpen(true)} className="w-full bg-slate-900 border border-white/5 p-7 rounded-[2.5rem] flex justify-between items-center shadow-lg hover:border-amber-500/20 transition-all active:scale-95">
          <div className="text-right">
            <p className="text-[10px] text-white/30 font-black uppercase tracking-widest">المحافظة</p>
            <p className="text-2xl font-black">{location.city}</p>
          </div>
          <i className="fas fa-chevron-down text-amber-500"></i>
        </button>

        <button onClick={() => { setIsAreaOpen(true); setSearchQuery(""); }} className="w-full bg-slate-900 border border-white/5 p-7 rounded-[2.5rem] flex justify-between items-center shadow-lg hover:border-amber-500/20 transition-all active:scale-95">
          <div className="text-right">
            <p className="text-[10px] text-white/30 font-black uppercase tracking-widest">المنطقة / الحي</p>
            <p className="text-2xl font-black">{location.neighborhood}</p>
          </div>
          <i className="fas fa-chevron-down text-amber-500"></i>
        </button>
      </div>

      <button onClick={onNext} className="w-full gold-gradient text-white font-black py-8 rounded-[3.5rem] text-3xl shadow-2xl active:scale-95 transition-all shadow-amber-500/20">ثبت الموقع هسا</button>

      {/* Bottom Sheet: City Selector */}
      {isCityOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col justify-end animate-fade-in">
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" onClick={() => setIsCityOpen(false)}></div>
          <div className="relative bg-slate-900 rounded-t-[4rem] border-t-4 border-amber-500/50 max-h-[80vh] flex flex-col animate-slide-up shadow-[0_-20px_50px_rgba(0,0,0,1)]">
            <div className="w-16 h-1.5 bg-white/10 rounded-full mx-auto my-6"></div>
            <h3 className="text-2xl font-black text-amber-500 px-10 mb-6 italic tracking-tight">اختر المحافظة</h3>
            <div className="flex-1 overflow-y-auto p-6 space-y-3 pb-12 no-scrollbar">
              {cities.map(c => (
                <button key={c} onClick={() => { setLocation(p => ({ ...p, city: c, neighborhood: regions[c][0] })); setIsCityOpen(false); }} className={`w-full p-7 text-right font-black text-2xl rounded-3xl transition-all ${location.city === c ? 'bg-amber-500 text-slate-950 shadow-xl scale-[1.02]' : 'bg-white/5 text-white/70 hover:bg-white/10'}`}>{c}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Sheet: Area Selector */}
      {isAreaOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col justify-end animate-fade-in">
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" onClick={() => setIsAreaOpen(false)}></div>
          <div className="relative bg-slate-900 rounded-t-[4rem] border-t-4 border-amber-500/50 max-h-[85vh] flex flex-col animate-slide-up shadow-[0_-20px_50px_rgba(0,0,0,1)]">
            <div className="w-16 h-1.5 bg-white/10 rounded-full mx-auto my-6"></div>
            <div className="px-10 mb-6">
              <h3 className="text-2xl font-black text-amber-500 mb-4 italic tracking-tight">اختر الحي في {location.city}</h3>
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="ابحث عن حيّك..." 
                  value={searchQuery} 
                  onChange={(e) => setSearchQuery(e.target.value)} 
                  className="w-full bg-white/5 border border-white/10 p-6 rounded-[2rem] font-bold text-white outline-none focus:border-amber-500 transition-all pr-14 shadow-inner" 
                />
                <i className="fas fa-search absolute right-6 top-1/2 -translate-y-1/2 text-white/20"></i>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-3 pb-16 no-scrollbar">
              {filteredNeighborhoods.map(a => (
                <button key={a} onClick={() => { setLocation(p => ({ ...p, neighborhood: a })); setIsAreaOpen(false); }} className={`w-full p-7 text-right font-black text-2xl rounded-3xl transition-all ${location.neighborhood === a ? 'bg-amber-500 text-slate-950 shadow-xl scale-[1.02]' : 'bg-white/5 text-white/70 hover:bg-white/10'}`}>{a}</button>
              ))}
              {filteredNeighborhoods.length === 0 && <div className="p-10 text-center text-white/20 font-bold italic">ما لقينا هالمنطقة.. دور بكلمة ثانية</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* --- Global Sub-Components --- */

const NavButton: React.FC<{ icon: string, label: string, active?: boolean, onClick?: () => void }> = ({ icon, label, active, onClick }) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-1.5 transition-all ${active ? 'text-amber-500 scale-110' : 'text-white/20 opacity-50'}`}>
    <i className={`fas ${icon} text-xl`}></i>
    <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
  </button>
);

const MealCard: React.FC<{ meal: Meal, isFavorite: boolean, onFavorite: () => void, onClick: () => void }> = ({ meal, isFavorite, onFavorite, onClick }) => (
  <div className="group relative bg-slate-900 border border-white/10 rounded-[3.5rem] overflow-hidden shadow-2xl transition-all active:scale-[0.98] hover:border-amber-500/20">
    <div className="relative h-64" onClick={onClick}>
      <img src={meal.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[4000ms]" />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent"></div>
      <div className="absolute top-8 right-8 bg-slate-950/90 backdrop-blur-xl px-6 py-3 rounded-2xl border border-white/10 shadow-2xl">
        <span className="text-3xl font-black text-amber-500 leading-none">{meal.price} <span className="text-[12px] opacity-40">د.أ</span></span>
      </div>
    </div>
    <div className="absolute top-8 left-8 z-10">
      <button onClick={(e) => { e.stopPropagation(); onFavorite(); }} className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 transition-all ${isFavorite ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-white/10 text-white border-white/10'}`}>
        <i className={`${isFavorite ? 'fas' : 'far'} fa-heart text-xl`}></i>
      </button>
    </div>
    <div className="p-10 pt-6" onClick={onClick}>
      <h4 className="font-black text-2xl mb-2 truncate group-hover:text-amber-500 transition-colors leading-tight">{meal.name}</h4>
      <p className="text-white/40 text-xs italic mb-6 line-clamp-2 leading-relaxed">"{meal.description}"</p>
      <div className="flex items-center justify-between pt-6 border-t border-white/5">
        <span className="text-[10px] font-black text-amber-500/60 uppercase tracking-widest flex items-center gap-2"><i className="fas fa-map-pin"></i> {meal.location}</span>
        <span className="text-[10px] font-black text-amber-500 flex items-center gap-1.5"><i className="fas fa-star text-[8px]"></i> {meal.rating}</span>
      </div>
    </div>
  </div>
);

const HistoryView: React.FC<{ history: SearchRecord[] }> = ({ history }) => (
  <div className="p-8 pb-40 animate-fade-in">
    <h2 className="text-4xl font-black mb-10 tracking-tighter italic">سجلك <span className="text-amber-500">نخبة</span></h2>
    <div className="space-y-4">
      {history.map((record, idx) => (
        <div key={record.id || idx} className="bg-slate-900 p-7 rounded-[2.5rem] border border-white/5 flex justify-between items-center group active:scale-95 transition-all shadow-xl">
          <div>
            <span className="text-amber-500 font-black text-2xl">{record.budget} <span className="text-[10px] opacity-40 tracking-widest uppercase">د.أ</span></span>
            <p className="text-[10px] text-white/30 font-bold mt-2 uppercase tracking-tight">{record.location.neighborhood}، {record.location.city}</p>
          </div>
          <span className="text-[9px] text-white/10 font-black uppercase tracking-[0.2em]">{new Date(record.timestamp).toLocaleDateString('ar-JO')}</span>
        </div>
      ))}
      {history.length === 0 && <div className="p-20 text-center opacity-20 italic font-black">ما في سجل هسا.. بلش استكشف!</div>}
    </div>
  </div>
);

const ExploreView: React.FC<{ onSelectMeal: (m: Meal) => void, favorites: Meal[], toggleFavorite: (m: Meal) => void }> = ({ onSelectMeal, favorites, toggleFavorite }) => {
  const trending: Meal[] = [
    { id: 't1', name: "شاورما ضيعتنا - سوبر دبل", description: "الأكثر طلباً في عمان، طعم الثومية الخرافي والخبز المحمص.", price: 3.25, currency: "JOD", category: "شاورما", imageUrl: "https://images.unsplash.com/photo-1561651823-34feb02250e4", location: "شارع المدينة المنورة", rating: 4.8 },
    { id: 't2', name: "الكلحة - إفطار كامل", description: "أصالة الفطور الأردني، حمص وفول وفلافل بأجواء ملكية.", price: 4.50, currency: "JOD", category: "فطور", imageUrl: "https://images.unsplash.com/photo-1541518763669-27fef04b14ea", location: "الشميساني", rating: 4.7 }
  ];
  return (
    <div className="p-8 pb-40 animate-fade-in">
      <h2 className="text-4xl font-black mb-10 tracking-tighter italic leading-tight">لقمات <span className="text-amber-500">نخبة</span> ترند هسا</h2>
      <div className="grid gap-10">
        {trending.map(m => <MealCard key={m.id} meal={m} isFavorite={favorites.some(f => f.id === m.id)} onFavorite={() => toggleFavorite(m)} onClick={() => onSelectMeal(m)} />)}
      </div>
    </div>
  );
};

const ProfileView: React.FC<{ onSwitchLocation: () => void, favorites: Meal[], onSelectMeal: (m: Meal) => void, toggleFavorite: (m: Meal) => void }> = ({ onSwitchLocation, favorites, onSelectMeal, toggleFavorite }) => (
  <div className="p-8 pb-40 animate-fade-in">
    <div className="flex flex-col items-center mb-14 text-center">
      <div className="w-32 h-32 rounded-[3rem] gold-gradient p-1 mb-6 rotate-6 shadow-2xl transition-transform hover:rotate-0">
        <div className="w-full h-full rounded-[2.8rem] bg-slate-950 flex items-center justify-center overflow-hidden border-4 border-slate-950">
           <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=JordanianUser" className="w-full h-full object-cover" />
        </div>
      </div>
      <h2 className="text-3xl font-black tracking-tighter">أحمد الأردني</h2>
      <span className="text-[10px] font-black text-amber-500 uppercase tracking-[0.4em] mt-3 bg-amber-500/10 px-6 py-2 rounded-full border border-amber-500/10">VIP ELITE MEMBER</span>
    </div>
    <div className="space-y-4 mb-14">
      <button onClick={onSwitchLocation} className="w-full flex items-center justify-between p-8 bg-slate-900 rounded-[2.5rem] border border-white/5 active:scale-95 transition-all shadow-xl hover:border-amber-500/20">
        <div className="flex items-center gap-6">
          <i className="fas fa-map-pin text-amber-500 text-xl"></i>
          <span className="font-black text-xl italic tracking-tight">تغيير منطقتك</span>
        </div>
        <i className="fas fa-chevron-left text-white/10"></i>
      </button>
    </div>
    {favorites.length > 0 && (
      <section>
        <h3 className="text-2xl font-black mb-8 italic tracking-tighter border-r-4 border-amber-500 pr-4">مفضلاتي النخبة</h3>
        <div className="space-y-6">
          {favorites.map(m => <MealCard key={m.id} meal={m} isFavorite={true} onFavorite={() => toggleFavorite(m)} onClick={() => onSelectMeal(m)} />)}
        </div>
      </section>
    )}
  </div>
);

const LoadingSpinner: React.FC = () => (
  <div className="flex-1 flex flex-col items-center justify-center p-10 text-center animate-fade-in min-h-[70vh] bg-slate-950">
    <div className="relative w-48 h-48 mb-12">
      <div className="absolute inset-0 rounded-full border-4 border-amber-500/5 animate-spin"></div>
      <div className="absolute inset-0 flex items-center justify-center">
        <i className="fas fa-bolt text-7xl text-amber-500 animate-pulse drop-shadow-[0_0_15px_rgba(245,158,11,0.5)]"></i>
      </div>
    </div>
    <h3 className="text-3xl font-black mb-2 tracking-tighter italic">بنشوفلك أحسن اللقمات في منطقتك...</h3>
    <p className="text-white/20 text-[10px] tracking-[0.4em] uppercase font-black">سيرفرات الأردن VIP متصلة</p>
  </div>
);

export default App;
