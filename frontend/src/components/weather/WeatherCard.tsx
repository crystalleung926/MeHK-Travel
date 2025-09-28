import React from 'react';
import { Wind, Droplets, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';

// Import 3D Weather Icons
import sunIcon from '../../assets/3d Weather Icons/sun.png';
import cloudsIcon from '../../assets/3d Weather Icons/clouds.png';
import sunCloudsIcon from '../../assets/3d Weather Icons/sun-clouds.png';
import sunCloudsRainIcon from '../../assets/3d Weather Icons/sun-clouds-rain.png';
import cloudsSnowIcon from '../../assets/3d Weather Icons/clouds-snow.png';
import lightningIcon from '../../assets/3d Weather Icons/lightning.png';

interface WeatherData {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  uvIndex: number;
  visibility?: number;
  warning?: {
    type: string;
    message: string;
  };
}

interface WeatherCardProps {
  weatherData: WeatherData;
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  location?: string;
  date?: string;
}

const WeatherCard: React.FC<WeatherCardProps> = ({
  weatherData,
  isLoading,
  error,
  onRefresh,
  location = "Hong Kong",
  date
}) => {
  const { t } = useTranslation();
  const getWeatherIcon = (condition: string) => {
    const lowerCondition = condition.toLowerCase();
    
    if (lowerCondition.includes('thunder') || lowerCondition.includes('storm') || lowerCondition.includes('lightning')) {
      return <img src={lightningIcon} alt="Lightning" className="w-16 h-16 object-contain" />;
    } else if (lowerCondition.includes('snow') || lowerCondition.includes('blizzard')) {
      return <img src={cloudsSnowIcon} alt="Snow" className="w-16 h-16 object-contain" />;
    } else if (lowerCondition.includes('rain') || lowerCondition.includes('shower') || lowerCondition.includes('drizzle')) {
      return <img src={sunCloudsRainIcon} alt="Rain" className="w-16 h-16 object-contain" />;
    } else if (lowerCondition.includes('partly') || lowerCondition.includes('few clouds') || lowerCondition.includes('scattered')) {
      return <img src={sunCloudsIcon} alt="Partly Cloudy" className="w-16 h-16 object-contain" />;
    } else if (lowerCondition.includes('cloud') || lowerCondition.includes('overcast') || lowerCondition.includes('fog')) {
      return <img src={cloudsIcon} alt="Cloudy" className="w-16 h-16 object-contain" />;
    } else if (lowerCondition.includes('sun') || lowerCondition.includes('clear') || lowerCondition.includes('sunny')) {
      return <img src={sunIcon} alt="Sunny" className="w-16 h-16 object-contain" />;
    } else {
      return <img src={sunCloudsIcon} alt="Weather" className="w-16 h-16 object-contain" />;
    }
  };

  const getWeatherGradient = (condition: string) => {
    const lowerCondition = condition.toLowerCase();
    
    if (lowerCondition.includes('thunder') || lowerCondition.includes('storm') || lowerCondition.includes('lightning')) {
      return 'from-purple-400 via-purple-500 to-purple-600';
    } else if (lowerCondition.includes('snow') || lowerCondition.includes('blizzard')) {
      return 'from-gray-300 via-gray-400 to-gray-500';
    } else if (lowerCondition.includes('rain') || lowerCondition.includes('shower') || lowerCondition.includes('drizzle')) {
      return 'from-blue-600 via-blue-700 to-blue-800';
    } else if (lowerCondition.includes('sun') || lowerCondition.includes('clear') || lowerCondition.includes('sunny')) {
      return 'from-blue-400 via-blue-500 to-blue-600';
    } else if (lowerCondition.includes('cloud') || lowerCondition.includes('overcast') || lowerCondition.includes('fog')) {
      return 'from-gray-400 via-gray-500 to-gray-600';
    } else {
      return 'from-pink-400 via-pink-500 to-pink-600';
    }
  };

  const getWeatherBorderColor = (condition: string) => {
    const lowerCondition = condition.toLowerCase();
    
    if (lowerCondition.includes('thunder') || lowerCondition.includes('storm') || lowerCondition.includes('lightning')) {
      return 'border-purple-200';
    } else if (lowerCondition.includes('snow') || lowerCondition.includes('blizzard')) {
      return 'border-gray-200';
    } else if (lowerCondition.includes('rain') || lowerCondition.includes('shower') || lowerCondition.includes('drizzle')) {
      return 'border-blue-300';
    } else if (lowerCondition.includes('sun') || lowerCondition.includes('clear') || lowerCondition.includes('sunny')) {
      return 'border-blue-200';
    } else if (lowerCondition.includes('cloud') || lowerCondition.includes('overcast') || lowerCondition.includes('fog')) {
      return 'border-gray-200';
    } else {
      return 'border-pink-200';
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return new Date().toLocaleDateString('zh-TW', { 
      weekday: 'long', 
      month: 'short', 
      day: 'numeric' 
    });
    
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-TW', { 
      weekday: 'long', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  if (isLoading) {
    return (
      <div className="bg-gradient-to-br from-pink-50 to-purple-50 rounded-xl p-4 shadow-lg border border-pink-100">
        <div className="flex items-center justify-center space-x-2">
          <div className="w-4 h-4 border-2 border-pink-300 border-t-pink-600 rounded-full animate-spin"></div>
          <span className="text-gray-600 text-sm">{t('common.loading')}</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-gradient-to-br from-red-50 to-pink-50 rounded-xl p-4 shadow-lg border border-red-100">
        <div className="flex items-center space-x-2 text-red-600">
          <span className="text-lg">⚠️</span>
          <span className="font-medium text-sm">{t('weather.loadError')}</span>
        </div>
        <p className="text-red-500 text-xs mt-1">{error}</p>
        <button
          onClick={onRefresh}
          className="mt-2 px-3 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-xs transition-colors"
        >
          {t('common.retry')}
        </button>
      </div>
    );
  }

  return (
    <div className={`bg-gradient-to-br ${getWeatherGradient(weatherData.condition)} rounded-xl p-4 shadow-lg border ${getWeatherBorderColor(weatherData.condition)} relative overflow-hidden`}>
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-2 right-2 w-16 h-16 bg-white rounded-full"></div>
        <div className="absolute bottom-2 left-2 w-10 h-10 bg-white rounded-full"></div>
      </div>

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold text-white drop-shadow-lg">{location}</h3>
          <p className="text-xs text-white/90 drop-shadow-md">{formatDate(date)}</p>
        </div>
        <button
          onClick={onRefresh}
          className="p-1 text-white/80 hover:text-white hover:bg-white/20 rounded-lg transition-all duration-200"
          title={t('weather.refresh')}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {/* Main Weather Display */}
      <div className="relative z-10 flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="text-4xl">
            {getWeatherIcon(weatherData.condition)}
          </div>
          <div>
            <div className="text-3xl font-bold text-white drop-shadow-lg">
              {weatherData.temperature.toFixed(1)}°
            </div>
            {/* <div className="text-sm text-white/90 font-medium drop-shadow-md">
              {weatherData.condition}
            </div> */}
          </div>
        </div>
      </div>

      {/* Weather Details Grid */}
      <div className="relative z-10 grid grid-cols-3 gap-2">
        <div className="bg-white/80 backdrop-blur-sm rounded-lg p-2 flex items-center space-x-2 shadow-lg">
          <Wind className="w-4 h-4 text-pink-600" />
          <div>
            <div className="text-xs text-gray-600">{t('weather.windSpeed')}</div>
            <div className="text-xs font-semibold text-gray-800">{weatherData.windSpeed.toFixed(0)} km/h</div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-lg p-2 flex items-center space-x-2 shadow-lg">
          <Droplets className="w-4 h-4 text-pink-600" />
          <div>
            <div className="text-xs text-gray-600">{t('weather.humidity')}</div>
            <div className="text-xs font-semibold text-gray-800">{weatherData.humidity.toFixed(0)}%</div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-lg p-2 flex items-center space-x-2 shadow-lg">
          <Eye className="w-4 h-4 text-pink-600" />
          <div>
            <div className="text-xs text-gray-600">{t('weather.uvIndex')}</div>
            <div className="text-xs font-semibold text-gray-800">{weatherData.uvIndex.toFixed(0)}</div>
          </div>
        </div>
      </div>

      {/* Weather Warning */}
      {weatherData.warning && (
        <div className="relative z-10 mt-3 p-2 bg-yellow-100 border border-yellow-300 rounded-lg">
          <div className="flex items-center space-x-2">
            <span className="text-yellow-600 text-sm">⚠️</span>
            <div>
              <div className="text-yellow-800 font-medium text-xs">{weatherData.warning.type}</div>
              <div className="text-yellow-700 text-xs">{weatherData.warning.message}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WeatherCard;
