import React from 'react';
import { Navigation, Utensils, Train, Hospital, Umbrella, Accessibility } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAIRouterStore } from '../../stores/aiRouterStore';

interface RecommendationCard {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  prompt: string;
  color: string;
}

interface RecommendationCardsProps {
  className?: string;
}

const RecommendationCards: React.FC<RecommendationCardsProps> = ({
  className = ''
}) => {
  const { handleAIQuery } = useAIRouterStore();
  const { t } = useTranslation();

  const recommendationCards: RecommendationCard[] = [
    {
      id: 'lost',
      title: t('aiRouter.options.imLost.title'),
      description: t('aiRouter.options.imLost.description'),
      icon: <Train className="w-6 h-6" />,
      prompt: 'I\'m lost and need to find the nearest MTR station. Please help me get there.',
      color: 'bg-red-50 border-red-200 text-red-800 hover:bg-red-100'
    },
    {
      id: 'food',
      title: t('aiRouter.options.findFood.title'),
      description: t('aiRouter.options.findFood.description'),
      icon: <Utensils className="w-6 h-6" />,
      prompt: 'I want to eat hamburger, where can I go near my location?',
      color: 'bg-orange-50 border-orange-200 text-orange-800 hover:bg-orange-100'
    },
    {
      id: 'accessibility',
      title: t('aiRouter.options.accessibilityHelp.title'),
      description: t('aiRouter.options.accessibilityHelp.description'),
      icon: <Accessibility className="w-6 h-6" />,
      prompt: 'I need accessibility help. Please find covered routes for rainy weather, places with lifts to cross roads, and luggage storage facilities near my location.',
      color: 'bg-purple-50 border-purple-200 text-purple-800 hover:bg-purple-100'
    },
    {
      id: 'emergency',
      title: t('aiRouter.options.emergency.title'),
      description: t('aiRouter.options.emergency.description'),
      icon: <Hospital className="w-6 h-6" />,
      prompt: 'I need emergency help. Please find the nearest hospital.',
      color: 'bg-red-50 border-red-200 text-red-800 hover:bg-red-100'
    },
    {
      id: 'directions',
      title: t('aiRouter.options.getDirections.title'),
      description: t('aiRouter.options.getDirections.description'),
      icon: <Navigation className="w-6 h-6" />,
      prompt: 'I need directions to Central MTR station from my current location.',
      color: 'bg-blue-50 border-blue-200 text-blue-800 hover:bg-blue-100'
    }
  ];

  const handleCardClick = (card: RecommendationCard) => {
    handleAIQuery(card.prompt);
  };

  return (
    <div className={`${className} space-y-3`}>
      {recommendationCards.map((card) => (
        <button
          key={card.id}
          onClick={() => handleCardClick(card)}
          className={`w-full p-4 rounded-lg border-2 transition-all duration-200 hover:scale-105 shadow-sm ${card.color}`}
        >
          <div className="flex items-center space-x-3">
            {card.icon}
            <div className="text-left">
              <div className="font-medium text-sm">{card.title}</div>
              <div className="text-xs opacity-75">{card.description}</div>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
};

export default RecommendationCards;
