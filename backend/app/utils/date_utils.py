from datetime import datetime
from typing import Dict, Any
import logging

logger = logging.getLogger(__name__)


class DateUtils:
    """Utility class for date and time operations"""
    
    @staticmethod
    def get_current_date_info() -> Dict[str, str]:
        """Get current date information in various formats"""
        now = datetime.now()
        
        return {
            "iso_date": now.strftime("%Y/%m/%d"),  # 2025/09/21
            "chinese_date": now.strftime("%Y年%m月%d日"),  # 2025年09月21日
            "short_date": now.strftime("%m/%d"),  # 09/21
            "time": now.strftime("%H:%M"),  # 14:30
            "datetime": now.strftime("%Y-%m-%d %H:%M:%S"),  # 2025-09-21 14:30:00
            "weekday": now.strftime("%A"),  # Sunday
            "chinese_weekday": now.strftime("%A"),  # Will need translation
        }
    
    @staticmethod
    def get_today_for_search() -> str:
        """Get today's date in the format expected by search tools"""
        return datetime.now().strftime("%Y/%m/%d")
    
    @staticmethod
    def get_today_chinese() -> str:
        """Get today's date in Chinese format"""
        return datetime.now().strftime("%Y年%m月%d日")
    
    @staticmethod
    def is_today(date_str: str) -> bool:
        """Check if a date string represents today"""
        try:
            if "/" in date_str:
                date_obj = datetime.strptime(date_str, "%Y/%m/%d")
            elif "年" in date_str and "月" in date_str and "日" in date_str:
                # Parse Chinese date format like "2025年09月21日"
                import re
                match = re.match(r"(\d{4})年(\d{1,2})月(\d{1,2})日", date_str)
                if match:
                    year, month, day = match.groups()
                    date_obj = datetime(int(year), int(month), int(day))
                else:
                    return False
            else:
                return False
            
            today = datetime.now().date()
            return date_obj.date() == today
        except Exception as e:
            logger.error(f"Error parsing date {date_str}: {e}")
            return False
    
    @staticmethod
    def format_date_for_display(date_str: str) -> str:
        """Format a date string for display to users"""
        try:
            if "/" in date_str:
                date_obj = datetime.strptime(date_str, "%Y/%m/%d")
                return date_obj.strftime("%Y年%m月%d日")
            else:
                return date_str
        except Exception as e:
            logger.error(f"Error formatting date {date_str}: {e}")
            return date_str


