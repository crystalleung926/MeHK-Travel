"""
Event Data Importer Utility

This utility handles importing event data from CSV and Excel files
and preparing it for vector search and full-text search.
"""

import os
import logging
import pandas as pd
from typing import List, Dict, Any, Optional, Union
from datetime import datetime, date, time
import re
from .event_model import EventModel, EventSearchQuery

logger = logging.getLogger(__name__)


class EventImporter:
    """Utility for importing event data from various file formats."""
    
    def __init__(self):
        """Initialize the event importer."""
        self.supported_formats = ['.csv', '.xlsx', '.xls']
        self.required_columns = [
            'Event_Name', 'Event_Type', 'Date_Start', 'Date_End', 
            'Time_Start', 'Time_End', 'Price', 'Location', 'Directions', 'URL'
        ]
    
    def validate_file(self, file_path: str) -> bool:
        """
        Validate if the file is supported and has required columns.
        
        Args:
            file_path: Path to the file to validate
            
        Returns:
            bool: True if file is valid, False otherwise
        """
        try:
            # Check file extension
            file_ext = os.path.splitext(file_path)[1].lower()
            if file_ext not in self.supported_formats:
                logger.error(f"Unsupported file format: {file_ext}")
                return False
            
            # Check if file exists
            if not os.path.exists(file_path):
                logger.error(f"File not found: {file_path}")
                return False
            
            # Try to read the file and check columns
            if file_ext == '.csv':
                df = pd.read_csv(file_path, nrows=0)  # Read only headers
            else:
                df = pd.read_excel(file_path, nrows=0)  # Read only headers
            
            # Check required columns
            missing_columns = set(self.required_columns) - set(df.columns)
            if missing_columns:
                logger.error(f"Missing required columns: {missing_columns}")
                return False
            
            logger.info(f"File validation successful: {file_path}")
            return True
            
        except Exception as e:
            logger.error(f"Error validating file {file_path}: {str(e)}")
            return False
    
    def parse_date(self, date_str: str) -> Optional[date]:
        """
        Parse date string to date object.
        
        Args:
            date_str: Date string to parse
            
        Returns:
            date: Parsed date object or None if parsing fails
        """
        if pd.isna(date_str) or not date_str:
            return None
        
        try:
            # Try different date formats
            date_formats = [
                '%Y-%m-%d',
                '%m/%d/%Y',
                '%d/%m/%Y',
                '%Y-%m-%d %H:%M:%S',
                '%m/%d/%Y %H:%M:%S',
                '%d/%m/%Y %H:%M:%S'
            ]
            
            for fmt in date_formats:
                try:
                    return datetime.strptime(str(date_str).strip(), fmt).date()
                except ValueError:
                    continue
            
            # If no format matches, try pandas parsing
            return pd.to_datetime(date_str).date()
            
        except Exception as e:
            logger.warning(f"Could not parse date '{date_str}': {str(e)}")
            return None
    
    def parse_time(self, time_str: str) -> Optional[time]:
        """
        Parse time string to time object.
        
        Args:
            time_str: Time string to parse
            
        Returns:
            time: Parsed time object or None if parsing fails
        """
        if pd.isna(time_str) or not time_str:
            return None
        
        try:
            # Try different time formats
            time_formats = [
                '%H:%M',
                '%H:%M:%S',
                '%I:%M %p',
                '%I:%M:%S %p'
            ]
            
            for fmt in time_formats:
                try:
                    return datetime.strptime(str(time_str).strip(), fmt).time()
                except ValueError:
                    continue
            
            # If no format matches, try pandas parsing
            return pd.to_datetime(time_str).time()
            
        except Exception as e:
            logger.warning(f"Could not parse time '{time_str}': {str(e)}")
            return None
    
    def parse_price(self, price_str: str) -> Optional[float]:
        """
        Parse price string to float.
        
        Args:
            price_str: Price string to parse
            
        Returns:
            float: Parsed price or None if parsing fails
        """
        if pd.isna(price_str) or not price_str:
            return None
        
        try:
            # Remove currency symbols and clean the string
            cleaned = re.sub(r'[^\d.,]', '', str(price_str))
            if not cleaned:
                return None
            
            # Handle different decimal separators
            if ',' in cleaned and '.' in cleaned:
                # Assume comma is thousands separator
                cleaned = cleaned.replace(',', '')
            elif ',' in cleaned:
                # Assume comma is decimal separator
                cleaned = cleaned.replace(',', '.')
            
            return float(cleaned)
            
        except Exception as e:
            logger.warning(f"Could not parse price '{price_str}': {str(e)}")
            return None
    
    def import_from_csv(self, file_path: str, encoding: str = 'utf-8') -> List[EventModel]:
        """
        Import events from CSV file.
        
        Args:
            file_path: Path to the CSV file
            encoding: File encoding (default: utf-8)
            
        Returns:
            List[EventModel]: List of parsed event models
        """
        try:
            df = pd.read_csv(file_path, encoding=encoding)
            return self._process_dataframe(df)
            
        except Exception as e:
            logger.error(f"Error importing CSV file {file_path}: {str(e)}")
            return []
    
    def import_from_excel(self, file_path: str, sheet_name: str = 0) -> List[EventModel]:
        """
        Import events from Excel file.
        
        Args:
            file_path: Path to the Excel file
            sheet_name: Name or index of the sheet to read
            
        Returns:
            List[EventModel]: List of parsed event models
        """
        try:
            df = pd.read_excel(file_path, sheet_name=sheet_name)
            return self._process_dataframe(df)
            
        except Exception as e:
            logger.error(f"Error importing Excel file {file_path}: {str(e)}")
            return []
    
    def _process_dataframe(self, df: pd.DataFrame) -> List[EventModel]:
        """
        Process DataFrame and convert to EventModel objects.
        
        Args:
            df: Pandas DataFrame with event data
            
        Returns:
            List[EventModel]: List of parsed event models
        """
        events = []
        
        for index, row in df.iterrows():
            try:
                # Parse the row data
                event_data = {
                    'event_name': str(row['Event_Name']).strip() if pd.notna(row['Event_Name']) else '',
                    'event_type': str(row['Event_Type']).strip() if pd.notna(row['Event_Type']) else '',
                    'date_start': self.parse_date(row['Date_Start']),
                    'date_end': self.parse_date(row['Date_End']),
                    'time_start': self.parse_time(row['Time_Start']),
                    'time_end': self.parse_time(row['Time_End']),
                    'price': self.parse_price(row['Price']),
                    'location': str(row['Location']).strip() if pd.notna(row['Location']) else '',
                    'directions': str(row['Directions']).strip() if pd.notna(row['Directions']) else None,
                    'url': str(row['URL']).strip() if pd.notna(row['URL']) else None,
                }
                
                # Create EventModel
                event = EventModel(**event_data)
                
                # Generate search text
                event.search_text = event.generate_search_text()
                
                # Generate place_id if not provided
                if not event.place_id:
                    event.place_id = f"event_{event.event_name.lower().replace(' ', '_')}_{index}"
                
                events.append(event)
                
            except Exception as e:
                logger.warning(f"Error processing row {index}: {str(e)}")
                continue
        
        logger.info(f"Successfully processed {len(events)} events")
        return events
    
    def import_events(self, file_path: str, **kwargs) -> List[EventModel]:
        """
        Import events from file (auto-detect format).
        
        Args:
            file_path: Path to the file
            **kwargs: Additional arguments for specific importers
            
        Returns:
            List[EventModel]: List of parsed event models
        """
        if not self.validate_file(file_path):
            return []
        
        file_ext = os.path.splitext(file_path)[1].lower()
        
        if file_ext == '.csv':
            encoding = kwargs.get('encoding', 'utf-8')
            return self.import_from_csv(file_path, encoding)
        elif file_ext in ['.xlsx', '.xls']:
            sheet_name = kwargs.get('sheet_name', 0)
            return self.import_from_excel(file_path, sheet_name)
        else:
            logger.error(f"Unsupported file format: {file_ext}")
            return []
    
    def export_events_to_csv(self, events: List[EventModel], output_path: str) -> bool:
        """
        Export events to CSV file.
        
        Args:
            events: List of EventModel objects
            output_path: Path for the output CSV file
            
        Returns:
            bool: True if export successful, False otherwise
        """
        try:
            # Convert events to dictionaries
            data = []
            for event in events:
                event_dict = event.to_dict()
                # Convert datetime objects to strings
                for key, value in event_dict.items():
                    if isinstance(value, (datetime, date, time)):
                        event_dict[key] = value.isoformat()
                data.append(event_dict)
            
            # Create DataFrame and export
            df = pd.DataFrame(data)
            df.to_csv(output_path, index=False, encoding='utf-8')
            
            logger.info(f"Exported {len(events)} events to {output_path}")
            return True
            
        except Exception as e:
            logger.error(f"Error exporting events to CSV: {str(e)}")
            return False
    
    def get_import_summary(self, events: List[EventModel]) -> Dict[str, Any]:
        """
        Get summary statistics for imported events.
        
        Args:
            events: List of EventModel objects
            
        Returns:
            Dict: Summary statistics
        """
        if not events:
            return {"total_events": 0}
        
        # Basic statistics
        total_events = len(events)
        event_types = set(event.event_type for event in events)
        locations = set(event.location for event in events)
        
        # Price statistics
        prices = [event.price for event in events if event.price is not None]
        price_stats = {
            "min_price": min(prices) if prices else None,
            "max_price": max(prices) if prices else None,
            "avg_price": sum(prices) / len(prices) if prices else None,
            "free_events": sum(1 for event in events if event.price == 0 or event.price is None)
        }
        
        # Date statistics
        dates = [event.date_start for event in events if event.date_start]
        date_stats = {
            "earliest_date": min(dates) if dates else None,
            "latest_date": max(dates) if dates else None,
            "date_range_days": (max(dates) - min(dates)).days if dates and len(dates) > 1 else 0
        }
        
        return {
            "total_events": total_events,
            "unique_event_types": len(event_types),
            "unique_locations": len(locations),
            "event_types": list(event_types),
            "locations": list(locations),
            "price_statistics": price_stats,
            "date_statistics": date_stats
        }