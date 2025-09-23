import re
import json
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime

logger = logging.getLogger(__name__)


class EventDataParser:
    """Utility class for parsing and cleaning event data from web search results"""
    
    @staticmethod
    def clean_event_data(raw_event: Dict[str, Any]) -> Dict[str, Any]:
        """Clean and structure raw event data from web search"""
        cleaned = {
            "event_name": EventDataParser._extract_event_name(raw_event),
            "event_type": EventDataParser._determine_event_type(raw_event),
            "date_start": EventDataParser._extract_date(raw_event),
            "date_end": EventDataParser._extract_end_date(raw_event),
            "time": EventDataParser._extract_time(raw_event),
            "location": EventDataParser._extract_location(raw_event),
            "address": EventDataParser._extract_address(raw_event),
            "price": EventDataParser._extract_price(raw_event),
            "description": EventDataParser._clean_description(raw_event),
            "url": raw_event.get("url", ""),
            "website": raw_event.get("website", ""),
            "source": raw_event.get("source", "web_search"),
            "latitude": None,
            "longitude": None
        }
        
        # Remove empty fields
        cleaned = {k: v for k, v in cleaned.items() if v and v != ""}
        
        return cleaned
    
    @staticmethod
    def _extract_event_name(raw_event: Dict[str, Any]) -> str:
        """Extract proper event name from raw data"""
        name = raw_event.get("event_name", "").strip()
        title = raw_event.get("title", "").strip()
        description = raw_event.get("description", "").strip()
        
        # If name is generic, try to extract from title or description
        if name.lower() in ["events", "event", "活動", "untitled", ""]:
            if title and title.lower() not in ["events", "event", "活動"]:
                return title
            elif description:
                # Try to extract event name from description
                lines = description.split('\n')
                for line in lines[:3]:  # Check first 3 lines
                    line = line.strip()
                    if line and len(line) > 5 and not line.lower().startswith(('loading', 'filter', 'category', 'date', 'venue')):
                        return line
                return description[:100] + "..." if len(description) > 100 else description
        
        return name if name else "Unknown Event"
    
    @staticmethod
    def _determine_event_type(raw_event: Dict[str, Any]) -> str:
        """Determine event type based on content"""
        content = f"{raw_event.get('event_name', '')} {raw_event.get('description', '')}".lower()
        
        if any(keyword in content for keyword in ["concert", "音樂", "演唱會", "live", "music"]):
            return "music"
        elif any(keyword in content for keyword in ["exhibition", "展覽", "art", "藝術", "gallery"]):
            return "art_exhibition"
        elif any(keyword in content for keyword in ["sports", "運動", "rugby", "football", "basketball", "tennis"]):
            return "sports"
        elif any(keyword in content for keyword in ["festival", "節慶", "celebration", "慶祝"]):
            return "festival"
        elif any(keyword in content for keyword in ["food", "美食", "dining", "restaurant", "cooking"]):
            return "food"
        elif any(keyword in content for keyword in ["family", "親子", "children", "kids", "family"]):
            return "family"
        elif any(keyword in content for keyword in ["cultural", "文化", "heritage", "tradition"]):
            return "cultural"
        else:
            return "general"
    
    @staticmethod
    def _extract_date(raw_event: Dict[str, Any]) -> str:
        """Extract start date from event data"""
        # Check various date fields
        date_fields = ["date_start", "date", "start_date", "event_date"]
        for field in date_fields:
            if raw_event.get(field):
                date_str = str(raw_event[field]).strip()
                if date_str and date_str.lower() not in ["", "null", "none"]:
                    return EventDataParser._normalize_date(date_str)
        
        # Try to extract date from description
        description = raw_event.get("description", "")
        date_patterns = [
            r'(\d{1,2}/\d{1,2})',  # MM/DD
            r'(\d{1,2}-\d{1,2})',  # MM-DD
            r'(\d{4}年\d{1,2}月\d{1,2}日)',  # Chinese date
            r'(\d{1,2}月\d{1,2}日)',  # Chinese month/day
        ]
        
        for pattern in date_patterns:
            match = re.search(pattern, description)
            if match:
                return EventDataParser._normalize_date(match.group(1))
        
        return ""
    
    @staticmethod
    def _extract_end_date(raw_event: Dict[str, Any]) -> Optional[str]:
        """Extract end date if available"""
        end_date = raw_event.get("date_end")
        if end_date and str(end_date).strip() not in ["", "null", "none"]:
            return EventDataParser._normalize_date(str(end_date))
        return None
    
    @staticmethod
    def _extract_time(raw_event: Dict[str, Any]) -> Optional[str]:
        """Extract time information"""
        time_fields = ["time", "start_time", "event_time"]
        for field in time_fields:
            if raw_event.get(field):
                time_str = str(raw_event[field]).strip()
                if time_str and time_str.lower() not in ["", "null", "none"]:
                    return time_str
        
        # Try to extract time from description
        description = raw_event.get("description", "")
        time_patterns = [
            r'(\d{1,2}:\d{2})',  # HH:MM
            r'(\d{1,2}am|\d{1,2}pm)',  # 12am, 2pm
            r'(\d{1,2}時\d{2}分)',  # Chinese time
        ]
        
        for pattern in time_patterns:
            match = re.search(pattern, description, re.IGNORECASE)
            if match:
                return match.group(1)
        
        return None
    
    @staticmethod
    def _extract_location(raw_event: Dict[str, Any]) -> str:
        """Extract location information"""
        location = raw_event.get("location", "").strip()
        if location and location.lower() not in ["", "null", "none"]:
            return location
        
        # Try to extract from description
        description = raw_event.get("description", "")
        # Look for common Hong Kong venues
        hk_venues = [
            "AsiaWorld-Expo", "Hong Kong Convention Centre", "PMQ", "元創方",
            "Central", "Tsim Sha Tsui", "Causeway Bay", "Wan Chai",
            "Hong Kong Coliseum", "紅館", "K11", "海港城"
        ]
        
        for venue in hk_venues:
            if venue.lower() in description.lower():
                return venue
        
        return ""
    
    @staticmethod
    def _extract_address(raw_event: Dict[str, Any]) -> Optional[str]:
        """Extract address if available"""
        address = raw_event.get("address")
        if address and str(address).strip() not in ["", "null", "none"]:
            return str(address).strip()
        return None
    
    @staticmethod
    def _extract_price(raw_event: Dict[str, Any]) -> str:
        """Extract price information"""
        price = raw_event.get("price", "").strip()
        if price and price.lower() not in ["", "null", "none", "free"]:
            return price
        
        # Try to extract price from description
        description = raw_event.get("description", "")
        price_patterns = [
            r'(\$?\d+(?:,\d{3})*(?:\.\d{2})?)',  # $100, $1,000.00
            r'(HKD\s*\d+)',  # HKD 100
            r'(HK\$\s*\d+)',  # HK$ 100
            r'(\d+\s*元)',  # Chinese currency
        ]
        
        for pattern in price_patterns:
            match = re.search(pattern, description)
            if match:
                return match.group(1)
        
        return "Free" if "free" in description.lower() else ""
    
    @staticmethod
    def _clean_description(raw_event: Dict[str, Any]) -> str:
        """Clean and format description"""
        description = raw_event.get("description", "").strip()
        
        if not description:
            return ""
        
        # Remove common web artifacts
        artifacts = [
            "loading", "Filter", "Category", "Date", "Venue", "0", "All Events",
            "loading...", "Filter...", "Category...", "Date...", "Venue..."
        ]
        
        lines = description.split('\n')
        cleaned_lines = []
        
        for line in lines:
            line = line.strip()
            if line and not any(artifact.lower() in line.lower() for artifact in artifacts):
                cleaned_lines.append(line)
        
        # Join lines and limit length
        cleaned = '\n'.join(cleaned_lines)
        if len(cleaned) > 500:
            cleaned = cleaned[:500] + "..."
        
        return cleaned
    
    @staticmethod
    def _normalize_date(date_str: str) -> str:
        """Normalize date string to YYYY/MM/DD format"""
        try:
            # Handle different date formats
            if '/' in date_str:
                parts = date_str.split('/')
                if len(parts) == 2:  # MM/DD
                    current_year = datetime.now().year
                    return f"{current_year}/{parts[0].zfill(2)}/{parts[1].zfill(2)}"
                elif len(parts) == 3:  # YYYY/MM/DD or MM/DD/YYYY
                    if len(parts[0]) == 4:  # YYYY/MM/DD
                        return f"{parts[0]}/{parts[1].zfill(2)}/{parts[2].zfill(2)}"
                    else:  # MM/DD/YYYY
                        return f"{parts[2]}/{parts[0].zfill(2)}/{parts[1].zfill(2)}"
            elif '-' in date_str:
                parts = date_str.split('-')
                if len(parts) == 2:  # MM-DD
                    current_year = datetime.now().year
                    return f"{current_year}/{parts[0].zfill(2)}/{parts[1].zfill(2)}"
            elif '年' in date_str and '月' in date_str and '日' in date_str:
                # Chinese date format: 2025年09月21日
                match = re.match(r'(\d{4})年(\d{1,2})月(\d{1,2})日', date_str)
                if match:
                    year, month, day = match.groups()
                    return f"{year}/{month.zfill(2)}/{day.zfill(2)}"
        except Exception as e:
            logger.warning(f"Error normalizing date '{date_str}': {e}")
        
        return date_str
    
    @staticmethod
    def parse_events_from_web_results(web_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Parse and clean events from web search results"""
        events = []
        
        if not web_data.get("success", False):
            return events
        
        raw_events = web_data.get("events", [])
        if not raw_events:
            return events
        
        for raw_event in raw_events:
            try:
                cleaned_event = EventDataParser.clean_event_data(raw_event)
                if cleaned_event.get("event_name") and cleaned_event["event_name"] != "Unknown Event":
                    events.append(cleaned_event)
            except Exception as e:
                logger.error(f"Error cleaning event data: {e}")
                continue
        
        return events
    
    @staticmethod
    def group_events_by_type(events: List[Dict[str, Any]]) -> Dict[str, List[Dict[str, Any]]]:
        """Group events by type for better organization"""
        grouped = {}
        
        for event in events:
            event_type = event.get("event_type", "general")
            if event_type not in grouped:
                grouped[event_type] = []
            grouped[event_type].append(event)
        
        return grouped
    
    @staticmethod
    def format_events_for_display(events: List[Dict[str, Any]], max_events: int = 5) -> str:
        """Format events for display in AI response"""
        if not events:
            return "No events found for today."
        
        formatted_events = []
        for i, event in enumerate(events[:max_events], 1):
            name = event.get("event_name", "Unknown Event")
            event_type = event.get("event_type", "general")
            date = event.get("date_start", "")
            time = event.get("time", "")
            location = event.get("location", "")
            price = event.get("price", "")
            
            # Format event info
            event_info = f"{i}. **{name}**"
            if event_type != "general":
                event_info += f" ({event_type.replace('_', ' ').title()})"
            
            details = []
            if date:
                details.append(f"📅 {date}")
            if time:
                details.append(f"🕐 {time}")
            if location:
                details.append(f"📍 {location}")
            if price:
                details.append(f"💰 {price}")
            
            if details:
                event_info += f"\n   {', '.join(details)}"
            
            formatted_events.append(event_info)
        
        return "\n\n".join(formatted_events)


