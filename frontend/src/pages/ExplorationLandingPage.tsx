import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { 
  useSearchQuery,
  useSearchResults,
  useIsSearching,
  useSearchSuggestions,
  useIsLoaded,
  useHeroAnimation,
  useHandleSearch,
  useHandleSearchInputChange,
  useClearSearchResults,
  useSetSearchQuery,
  useInitializeAnimations
} from '../stores/explorationStore';

const ExplorationLandingPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  // Store state
  const searchQuery = useSearchQuery();
  const searchResults = useSearchResults();
  const isSearching = useIsSearching();
  const searchSuggestions = useSearchSuggestions();
  const isLoaded = useIsLoaded();
  const heroAnimation = useHeroAnimation();
  
  // Store actions
  const handleSearch = useHandleSearch();
  const handleSearchInputChange = useHandleSearchInputChange();
  const clearSearchResults = useClearSearchResults();
  const setSearchQuery = useSetSearchQuery();
  const initializeAnimations = useInitializeAnimations();

  useEffect(() => {
    initializeAnimations();
  }, [initializeAnimations]);



  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(searchQuery);
  };


  const aiFeatures = [
    {
      title: t('exploration.features.aiTripPlanner.title'),
      description: t('exploration.features.aiTripPlanner.description'),
      icon: '🤖',
      route: '/ai-planner',
      gradient: 'from-blue-500 to-purple-600',
      features: t('exploration.features.aiTripPlanner.features', { returnObjects: true }) as string[]
    },
    {
      title: t('exploration.features.aiSmartNavigation.title'),
      description: t('exploration.features.aiSmartNavigation.description'),
      icon: '🗺️',
      route: '/ai-router',
      gradient: 'from-green-500 to-blue-500',
      features: t('exploration.features.aiSmartNavigation.features', { returnObjects: true }) as string[]
    },
    {
      title: t('exploration.features.weatherCenter.title'),
      description: t('exploration.features.weatherCenter.description'),
      icon: '🌤️',
      route: '/weather',
      gradient: 'from-yellow-500 to-orange-500',
      features: t('exploration.features.weatherCenter.features', { returnObjects: true }) as string[]
    }
  ];

  return (
    <div className="bg-gradient-to-br from-purple-400 via-pink-500 to-purple-700 overflow-y-auto relative">

      {/* Hero Section */}
      <section className={`relative overflow-hidden transition-all duration-1000 ${isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
        {/* Landing Image Background */}
        <div className="absolute inset-0 overflow-hidden">
          <img
            src="/landing_img.JPG"
            alt="Hong Kong Skyline"
            className="w-full h-full object-cover filter blur-sm"
          />
          {/* Subtle overlay for text contrast */}
          <div className="absolute inset-0 bg-black/20"></div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-48 pb-40">
          <div className="text-center">
            <h1 className={`text-4xl md:text-6xl font-bold text-white mb-8 transition-all duration-1000 delay-300 drop-shadow-lg ${heroAnimation ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
              {t('exploration.title')}
            </h1>
            <p className={`text-xl md:text-2xl text-white mb-12 max-w-3xl mx-auto transition-all duration-1000 delay-500 ${heroAnimation ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
              {t('exploration.subtitle')}
            </p>

          </div>
        </div>
      </section>



      {/* AI Features Promotion */}
      <section className="w-full px-4 sm:px-6 lg:px-8 py-20 mb-20 bg-pink-50">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-pink-600 mb-6">
            {t('exploration.aiSmartAssistant')}
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            {t('exploration.aiAssistantDescription')}
          </p>
        </div>

        <div className="grid gap-12 md:grid-cols-3">
          {aiFeatures.map((feature, index) => (
            <div
              key={feature.title}
              className="group relative overflow-hidden bg-white backdrop-blur-md border border-gray-200 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-2"
              style={{ animationDelay: `${index * 200}ms` }}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}></div>
              
              <div className="relative p-10">
                <div className="text-center mb-8">
                  <div className="text-6xl mb-6">{feature.icon}</div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-4">{feature.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{feature.description}</p>
                </div>

                <div className="space-y-4 mb-10">
                  {feature.features.map((item: string, idx: number) => (
                    <div key={idx} className="flex items-center text-gray-600">
                      <div className="w-2 h-2 bg-gradient-to-r from-blue-400 to-indigo-400 rounded-full mr-3"></div>
                      {item}
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => navigate(feature.route)}
                  className={`w-full py-3 px-6 bg-gradient-to-r ${feature.gradient} text-white font-semibold rounded-xl hover:shadow-lg transition-all duration-300 transform hover:scale-105`}
                >
                  {t('exploration.tryNow')}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>


      {/* Call to Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16 pb-20">
        <div className="bg-white/20 backdrop-blur-md border border-white/30 rounded-3xl p-12 text-center text-white">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            {t('exploration.startJourney')}
          </h2>
          <p className="text-xl mb-8 text-purple-100">
            {t('exploration.startJourneyDescription')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate('/ai-planner')}
              className="bg-white text-purple-600 px-8 py-4 rounded-xl font-semibold hover:bg-gray-100 transition-all duration-300 transform hover:scale-105"
            >
              {t('exploration.startPlanningTrip')}
            </button>
            <button
              onClick={() => navigate('/discover')}
              className="bg-white/20 backdrop-blur-sm text-white px-8 py-4 rounded-xl font-semibold hover:bg-white/30 transition-all duration-300 transform hover:scale-105 border border-white/30"
            >
              {t('exploration.browseAllActivities')}
            </button>
          </div>
        </div>
      </section>

      {/* Custom CSS for animations */}
      <style>{`
        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }
        
        .animate-blob {
          animation: blob 7s infinite;
        }
        
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        
        .line-clamp-3 {
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
};

export default ExplorationLandingPage;
