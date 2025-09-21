import type { Event } from '../models/Event';

export const events: Event[] = [
  {
    id: '1',
    name: 'Hong Kong International Film Festival',
    title: 'Hong Kong International Film Festival',
    description: 'Asia\'s oldest international film festival showcasing the best of world cinema.',
    location: 'Central, Hong Kong',
    date: '2024-03-28',
    time: '19:00',
    price: '120',
    event_type: 'cultural',
    category: 'culture',
    url: 'https://example.com/hkiff',
    image: 'https://images.unsplash.com/photo-1489599800000-0b0b0b0b0b0b?w=400',
    isFree: false,
    isOutdoor: false
  },
  {
    id: '2',
    name: 'Victoria Harbour Light Show',
    title: 'Victoria Harbour Light Show',
    description: 'Spectacular light and sound show featuring Hong Kong\'s skyline.',
    location: 'Tsim Sha Tsui, Hong Kong',
    date: '2024-03-30',
    time: '20:00',
    price: '0',
    event_type: 'entertainment',
    category: 'entertainment',
    url: 'https://example.com/lightshow',
    image: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=400',
    isFree: true,
    isOutdoor: true
  },
  {
    id: '3',
    name: 'Hong Kong Food Festival',
    title: 'Hong Kong Food Festival',
    description: 'Celebrate the diverse culinary culture of Hong Kong with local and international cuisines.',
    location: 'Causeway Bay, Hong Kong',
    date: '2024-04-05',
    time: '12:00',
    price: '50',
    event_type: 'food',
    category: 'food',
    url: 'https://example.com/foodfest',
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400',
    isFree: false,
    isOutdoor: true
  },
  {
    id: '4',
    name: 'Art Basel Hong Kong',
    title: 'Art Basel Hong Kong',
    description: 'Premier international art fair featuring contemporary and modern art.',
    location: 'Wan Chai, Hong Kong',
    date: '2024-04-12',
    time: '10:00',
    price: '200',
    event_type: 'art',
    category: 'culture',
    url: 'https://example.com/artbasel',
    image: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=400',
    isFree: false,
    isOutdoor: false
  },
  {
    id: '5',
    name: 'Hong Kong Marathon',
    title: 'Hong Kong Marathon',
    description: 'Annual marathon race through the streets of Hong Kong.',
    location: 'Central, Hong Kong',
    date: '2024-04-20',
    time: '06:00',
    price: '300',
    event_type: 'sports',
    category: 'sports',
    url: 'https://example.com/marathon',
    image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400',
    isFree: false,
    isOutdoor: true
  },
  {
    id: '6',
    name: 'Hong Kong Jazz Festival',
    title: 'Hong Kong Jazz Festival',
    description: 'International jazz musicians performing in intimate venues across Hong Kong.',
    location: 'Central, Hong Kong',
    date: '2024-04-25',
    time: '19:30',
    price: '150',
    event_type: 'music',
    category: 'music',
    url: 'https://example.com/jazzfest',
    image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400',
    isFree: false,
    isOutdoor: false
  }
];

export const categories = [
  { id: 'all', name: 'All Events', icon: '🎪' },
  { id: 'culture', name: 'Culture & Arts', icon: '🎭' },
  { id: 'entertainment', name: 'Entertainment', icon: '🎪' },
  { id: 'food', name: 'Food & Drink', icon: '🍽️' },
  { id: 'sports', name: 'Sports', icon: '⚽' },
  { id: 'music', name: 'Music', icon: '🎵' },
  { id: 'technology', name: 'Technology', icon: '💻' },
  { id: 'business', name: 'Business', icon: '💼' }
];

export interface FilterOptions {
  category?: string;
  dateRange?: { start: string; end: string };
  location?: string;
  isFree?: boolean;
  isOutdoor?: boolean;
}

export const filterEvents = (eventsList: Event[], filters: FilterOptions): Event[] => {
  return eventsList.filter(event => {
    // Category filter
    if (filters.category && filters.category !== 'all' && event.category !== filters.category) {
      return false;
    }

    // Date range filter
    if (filters.dateRange?.start && event.date < filters.dateRange.start) {
      return false;
    }
    if (filters.dateRange?.end && event.date > filters.dateRange.end) {
      return false;
    }

    // Location filter
    if (filters.location && !event.location.toLowerCase().includes(filters.location.toLowerCase())) {
      return false;
    }

    // Free filter
    if (filters.isFree !== undefined && event.isFree !== filters.isFree) {
      return false;
    }

    // Outdoor filter
    if (filters.isOutdoor !== undefined && event.isOutdoor !== filters.isOutdoor) {
      return false;
    }

    return true;
  });
};

export const searchEvents = (query: string, eventsList: Event[]): Event[] => {
  if (!query.trim()) {
    return eventsList;
  }

  const searchTerm = query.toLowerCase();
  return eventsList.filter(event => 
    (event.title?.toLowerCase().includes(searchTerm)) ||
    event.description.toLowerCase().includes(searchTerm) ||
    event.location.toLowerCase().includes(searchTerm) ||
    (event.category?.toLowerCase().includes(searchTerm))
  );
};
