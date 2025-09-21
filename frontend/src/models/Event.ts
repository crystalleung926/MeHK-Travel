export interface Event {
  id: string;
  name: string;
  description: string;
  location: string;
  date: string;
  time?: string;
  price: string;
  event_type: string;
  url?: string;
  image?: string;
  category?: string;
  isFree?: boolean;
  isOutdoor?: boolean;
  title?: string;
}
