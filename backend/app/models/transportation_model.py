from dataclasses import dataclass
from typing import List, Optional, Dict, Any
import json


@dataclass
class TransportationOption:
    """Individual transportation option"""
    method: str  # "MTR", "Bus", "Taxi", "Minibus", "Walking", etc.
    description: str  # Detailed description of the route
    duration: Optional[str] = None  # Estimated travel time
    cost: Optional[str] = None  # Estimated cost
    frequency: Optional[str] = None  # How often it runs (for public transport)
    accessibility: Optional[str] = None  # Accessibility information


@dataclass
class TransportationGuide:
    """Complete transportation guide for a location"""
    location: str
    destination: str
    options: List[TransportationOption]
    general_tips: Optional[str] = None
    parking_info: Optional[str] = None
    accessibility_notes: Optional[str] = None
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for JSON serialization"""
        return {
            "location": self.location,
            "destination": self.destination,
            "options": [
                {
                    "method": opt.method,
                    "description": opt.description,
                    "duration": opt.duration,
                    "cost": opt.cost,
                    "frequency": opt.frequency,
                    "accessibility": opt.accessibility
                }
                for opt in self.options
            ],
            "general_tips": self.general_tips,
            "parking_info": self.parking_info,
            "accessibility_notes": self.accessibility_notes
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'TransportationGuide':
        """Create from dictionary"""
        options = [
            TransportationOption(
                method=opt.get("method", ""),
                description=opt.get("description", ""),
                duration=opt.get("duration"),
                cost=opt.get("cost"),
                frequency=opt.get("frequency"),
                accessibility=opt.get("accessibility")
            )
            for opt in data.get("options", [])
        ]
        
        return cls(
            location=data.get("location", ""),
            destination=data.get("destination", ""),
            options=options,
            general_tips=data.get("general_tips"),
            parking_info=data.get("parking_info"),
            accessibility_notes=data.get("accessibility_notes")
        )
    
    def to_formatted_string(self) -> str:
        """Convert to formatted string for display"""
        lines = []
        
        for option in self.options:
            lines.append(f"{option.method}: {option.description}")
            if option.duration:
                lines.append(f"  Duration: {option.duration}")
            if option.cost:
                lines.append(f"  Cost: {option.cost}")
            if option.frequency:
                lines.append(f"  Frequency: {option.frequency}")
            if option.accessibility:
                lines.append(f"  Accessibility: {option.accessibility}")
            lines.append("")  # Empty line between options
        
        if self.general_tips:
            lines.append(f"General Tips: {self.general_tips}")
        
        if self.parking_info:
            lines.append(f"Parking: {self.parking_info}")
        
        if self.accessibility_notes:
            lines.append(f"Accessibility: {self.accessibility_notes}")
        
        return "\n".join(lines)


class TransportationGenerator:
    """Generate transportation information for Hong Kong locations"""
    
    @staticmethod
    def generate_for_location(location: str, destination: str = "Central Hong Kong") -> TransportationGuide:
        """Generate transportation options for a given location"""
        
        # Common Hong Kong transportation patterns
        location_lower = location.lower()
        
        # MTR-based options (most common)
        mtr_options = []
        bus_options = []
        other_options = []
        
        # Determine MTR station based on location
        if "kowloon" in location_lower or "kaitak" in location_lower:
            mtr_options.append(TransportationOption(
                method="MTR",
                description="Take Tuen Ma Line to Kowloon Tong Station, then transfer to bus",
                duration="30-45 minutes",
                cost="HKD 15-25",
                frequency="Every 2-3 minutes"
            ))
            bus_options.append(TransportationOption(
                method="Bus",
                description="Routes 5C, 5D, 8, 13, 28 serve Kowloon City area",
                duration="20-30 minutes",
                cost="HKD 6-12",
                frequency="Every 5-10 minutes"
            ))
        
        elif "tsim sha tsui" in location_lower or "tsim sha" in location_lower:
            mtr_options.append(TransportationOption(
                method="MTR",
                description="Take Tsuen Wan Line to Tsim Sha Tsui Station",
                duration="15-25 minutes",
                cost="HKD 10-20",
                frequency="Every 2-3 minutes"
            ))
        
        elif "central" in location_lower:
            mtr_options.append(TransportationOption(
                method="MTR",
                description="Multiple lines serve Central Station",
                duration="5-15 minutes",
                cost="HKD 5-15",
                frequency="Every 1-2 minutes"
            ))
        
        elif "wan chai" in location_lower:
            mtr_options.append(TransportationOption(
                method="MTR",
                description="Take Island Line to Wan Chai Station",
                duration="10-20 minutes",
                cost="HKD 8-18",
                frequency="Every 2-3 minutes"
            ))
        
        elif "causeway bay" in location_lower:
            mtr_options.append(TransportationOption(
                method="MTR",
                description="Take Island Line to Causeway Bay Station",
                duration="12-22 minutes",
                cost="HKD 8-20",
                frequency="Every 2-3 minutes"
            ))
        
        elif "admiralty" in location_lower:
            mtr_options.append(TransportationOption(
                method="MTR",
                description="Take Island Line or Tsuen Wan Line to Admiralty Station",
                duration="8-18 minutes",
                cost="HKD 6-15",
                frequency="Every 1-2 minutes"
            ))
        
        elif "mong kok" in location_lower or "mongkok" in location_lower:
            mtr_options.append(TransportationOption(
                method="MTR",
                description="Take Tsuen Wan Line to Mong Kok Station",
                duration="18-28 minutes",
                cost="HKD 8-20",
                frequency="Every 2-3 minutes"
            ))
        
        elif "yau ma tei" in location_lower:
            mtr_options.append(TransportationOption(
                method="MTR",
                description="Take Tsuen Wan Line to Yau Ma Tei Station",
                duration="20-30 minutes",
                cost="HKD 8-22",
                frequency="Every 2-3 minutes"
            ))
        
        elif "jordan" in location_lower:
            mtr_options.append(TransportationOption(
                method="MTR",
                description="Take Tsuen Wan Line to Jordan Station",
                duration="22-32 minutes",
                cost="HKD 8-25",
                frequency="Every 2-3 minutes"
            ))
        
        elif "tai po" in location_lower:
            mtr_options.append(TransportationOption(
                method="MTR",
                description="Take East Rail Line to Tai Po Market Station",
                duration="35-50 minutes",
                cost="HKD 15-30",
                frequency="Every 3-5 minutes"
            ))
        
        elif "sha tin" in location_lower:
            mtr_options.append(TransportationOption(
                method="MTR",
                description="Take East Rail Line to Sha Tin Station",
                duration="30-45 minutes",
                cost="HKD 12-28",
                frequency="Every 3-5 minutes"
            ))
        
        elif "tung chung" in location_lower:
            mtr_options.append(TransportationOption(
                method="MTR",
                description="Take Tung Chung Line to Tung Chung Station",
                duration="25-35 minutes",
                cost="HKD 12-25",
                frequency="Every 3-4 minutes"
            ))
        
        else:
            # Generic MTR option
            mtr_options.append(TransportationOption(
                method="MTR",
                description="Take appropriate MTR line to nearest station",
                duration="20-40 minutes",
                cost="HKD 10-25",
                frequency="Every 2-4 minutes"
            ))
        
        # Add common bus options
        if not bus_options:
            bus_options.append(TransportationOption(
                method="Bus",
                description="Multiple bus routes serve the area",
                duration="25-45 minutes",
                cost="HKD 6-15",
                frequency="Every 5-15 minutes"
            ))
        
        # Add taxi option
        other_options.append(TransportationOption(
            method="Taxi/Uber",
            description="Direct option to destination",
            duration="15-30 minutes",
            cost="HKD 50-150",
            frequency="On-demand"
        ))
        
        # Add minibus option
        other_options.append(TransportationOption(
            method="Minibus",
            description="Green minibus routes connect to nearby MTR stations",
            duration="20-35 minutes",
            cost="HKD 8-20",
            frequency="Every 5-10 minutes"
        ))
        
        # Combine all options
        all_options = mtr_options + bus_options + other_options
        
        # Generate general tips
        general_tips = "Allow extra time during peak hours (7-9am, 6-8pm). Check MTR service status before traveling."
        
        return TransportationGuide(
            location=location,
            destination=destination,
            options=all_options,
            general_tips=general_tips,
            parking_info="Limited parking available. Consider public transport.",
            accessibility_notes="Most MTR stations and buses are wheelchair accessible. Check specific routes for accessibility."
        )
    
    @staticmethod
    def generate_simple_directions(location: str) -> str:
        """Generate simple directions string for backward compatibility"""
        guide = TransportationGenerator.generate_for_location(location)
        return guide.to_formatted_string()
